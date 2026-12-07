
import json
import sqlite3
import uuid

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from auth import init_db, router as auth_router
from gemini_service import analyze_project_pdf, analyze_project_text
from pdf_parser import extract_text_from_pdf
from ppt_parser import extract_text_from_pptx
from viva import init_viva_db, router as viva_router


# ==================================================
# Paths and configuration
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

DATABASE_PATH = BASE_DIR / "vivamind.db"

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".pptx",
}

MAX_FILE_SIZE = 10 * 1024 * 1024


# ==================================================
# Database connection
# ==================================================

def get_db_connection():
    connection = sqlite3.connect(
        str(DATABASE_PATH),
        timeout=20
    )
    connection.row_factory = sqlite3.Row
    return connection


# ==================================================
# Project database initialization
# ==================================================

def init_projects_db():

    connection = get_db_connection()

    try:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS vivamind_projects (
                project_id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                source TEXT NOT NULL,
                analysis_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )

        connection.commit()

        print("[Database] Project database initialized.")

    finally:
        connection.close()


# ==================================================
# Save analyzed project
# ==================================================

def save_project(
    project_id: str,
    filename: str,
    file_type: str,
    source: str,
    analysis: dict
):

    connection = get_db_connection()

    try:
        created_at = datetime.now(
            timezone.utc
        ).isoformat()

        connection.execute(
            """
            INSERT INTO vivamind_projects (
                project_id,
                filename,
                file_type,
                source,
                analysis_json,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                project_id,
                filename,
                file_type,
                source,
                json.dumps(analysis, ensure_ascii=False),
                created_at,
            )
        )

        connection.commit()

        print(
            f"[Database] Project saved: {project_id}"
        )

    finally:
        connection.close()


# ==================================================
# Convert database row to API response
# ==================================================

def format_project(row):

    analysis = json.loads(
        row["analysis_json"]
    )

    return {
        "project_id": row["project_id"],
        "id": row["project_id"],
        "title": Path(row["filename"]).stem,
        "filename": row["filename"],
        "file_type": row["file_type"],
        "source": row["source"],
        "analysis": analysis,
        "status": "reviewed",
        "review_status": "complete",
        "created_at": row["created_at"],
        "uploaded_at": row["created_at"],
    }


# ==================================================
# Get one project from database
# ==================================================

def find_project(project_id: str):

    connection = get_db_connection()

    try:
        row = connection.execute(
            """
            SELECT *
            FROM vivamind_projects
            WHERE project_id = ?
            """,
            (project_id,)
        ).fetchone()

        if row is None:
            return None

        return format_project(row)

    finally:
        connection.close()


# ==================================================
# Application startup
# ==================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    init_db()
    init_viva_db()
    init_projects_db()

    print("[VivaMind AI] Application startup complete.")

    yield

    print("[VivaMind AI] Application shutting down.")


app = FastAPI(
    title="VivaMind AI",
    version="1.0.0",
    lifespan=lifespan,
)


# ==================================================
# CORS
# ==================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# Root endpoint
# ==================================================

@app.get("/")
def root():

    return {
        "message": "VivaMind AI Backend is running"
    }


# ==================================================
# Upload and analyze project
# ==================================================

@app.post("/analyze-project")
async def analyze_uploaded_project(
    file: UploadFile = File(...)
):

    # Validate filename

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file has no filename."
        )

    safe_filename = Path(file.filename).name
    extension = Path(safe_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF or PPTX file."
        )

    # Read uploaded content

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must be 10 MB or less."
        )

    # Generate unique project ID

    project_id = f"local-{uuid.uuid4().hex}"

    stored_filename = f"{project_id}{extension}"

    file_path = UPLOAD_DIR / stored_filename

    try:
        file_path.write_bytes(content)

    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to save the uploaded document."
        ) from error

    # Extract document text

    try:

        if extension == ".pdf":

            extracted_text = extract_text_from_pdf(
                str(file_path)
            )

        else:

            extracted_text = extract_text_from_pptx(
                str(file_path)
            )

    except Exception as error:

        print(
            f"[Document] Extraction failed: {error}"
        )

        raise HTTPException(
            status_code=400,
            detail="Unable to read the uploaded document."
        ) from error

    # Gemini analysis

    try:

        if extracted_text.strip():

            print(
                f"[Document] Extracted text: {safe_filename}"
            )

            analysis = analyze_project_text(
                extracted_text
            )

            source = "document-text-extraction"

        elif extension == ".pdf":

            print(
                "[PDF] Using direct Gemini PDF analysis."
            )

            analysis = analyze_project_pdf(
                str(file_path)
            )

            source = "gemini-direct-pdf"

        else:

            raise HTTPException(
                status_code=400,
                detail=(
                    "No readable text found in this PPTX. "
                    "Please upload a text-based presentation."
                )
            )

        # Normalize analysis response

        if hasattr(analysis, "model_dump"):
            analysis = analysis.model_dump()

        if not isinstance(analysis, dict):
            analysis = {
                "summary": str(analysis)
            }

    except HTTPException:
        raise

    except Exception as error:

        print(
            f"[AI] Project analysis failed: {error}"
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "The AI analysis service is temporarily "
                "unavailable. Please try again shortly."
            )
        ) from error

    # Save project permanently in SQLite

    try:

        save_project(
            project_id=project_id,
            filename=safe_filename,
            file_type=extension.replace(".", "").upper(),
            source=source,
            analysis=analysis,
        )

    except Exception as error:

        print(
            f"[Database] Project save failed: {error}"
        )

        raise HTTPException(
            status_code=500,
            detail="AI analysis completed, but project saving failed."
        ) from error

    # API response

    return {
        "project_id": project_id,
        "id": project_id,
        "title": Path(safe_filename).stem,
        "filename": safe_filename,
        "file_type": extension.replace(".", "").upper(),
        "source": source,
        "status": "reviewed",
        "review_status": "complete",
        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "analysis": analysis,
    }


# ==================================================
# Get all projects
# ==================================================

@app.get("/projects")
def get_all_projects():

    connection = get_db_connection()

    try:

        rows = connection.execute(
            """
            SELECT *
            FROM vivamind_projects
            ORDER BY created_at DESC
            """
        ).fetchall()

        projects = [
            format_project(row)
            for row in rows
        ]

        return {
            "projects": projects,
            "total": len(projects),
        }

    finally:
        connection.close()


# ==================================================
# Get individual project
# ==================================================

@app.get("/projects/{project_id}")
def get_project(project_id: str):

    project = find_project(project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    return project


# ==================================================
# Get project review
# ==================================================

@app.get("/projects/{project_id}/review")
def get_project_review(project_id: str):

    project = find_project(project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project review not found."
        )

    return project


# ==================================================
# Authentication routes
# ==================================================

app.include_router(auth_router)


# ==================================================
# Viva Simulator routes
# ==================================================

app.include_router(viva_router)

import json
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from google import genai
from google.genai import errors, types

from gemini_service import api_key, MODELS
from pdf_parser import extract_text_from_pdf
from ppt_parser import extract_text_from_pptx


# ==================================================
# Router
# ==================================================

router = APIRouter(
    prefix="/viva",
    tags=["Viva Simulator"],
)


# ==================================================
# Gemini client
# ==================================================

client = genai.Client(
    api_key=api_key
)


# ==================================================
# Database
# ==================================================

def get_db():
    connection = sqlite3.connect(
        "vivamind.db",
        timeout=30
    )
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA busy_timeout = 30000")
    return connection


@contextmanager
def viva_write_transaction():
    """Open a short, explicit write transaction and always close it."""
    connection = get_db()
    try:
        connection.execute("BEGIN IMMEDIATE")
        yield connection
        connection.commit()
    except Exception:
        try:
            connection.rollback()
        except sqlite3.Error:
            pass
        raise
    finally:
        connection.close()


def init_viva_db():
    connection = get_db()
    try:
        # WAL is persistent for this database and is configured once at startup.
        connection.execute("PRAGMA journal_mode = WAL")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS viva_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                question_count INTEGER NOT NULL,
                interview_style TEXT NOT NULL,
                question_number INTEGER NOT NULL DEFAULT 1,
                current_question TEXT,
                current_topic TEXT,
                current_difficulty TEXT,
                completed INTEGER NOT NULL DEFAULT 0,
                started_at TEXT NOT NULL,
                ended_at TEXT,
                result_json TEXT
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS viva_answers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                question_number INTEGER NOT NULL,
                question TEXT NOT NULL,
                answer TEXT,
                skipped INTEGER NOT NULL DEFAULT 0,
                feedback_json TEXT,
                created_at TEXT NOT NULL
            )
        """)

        connection.commit()
    except Exception:
        try:
            connection.rollback()
        except sqlite3.Error:
            pass
        raise
    finally:
        connection.close()


# ==================================================
# Request models
# ==================================================

class CreateVivaRequest(BaseModel):
    project_id: str
    difficulty: str = "mixed"
    question_count: int = 10
    interview_style: str = "academic"


class AnswerRequest(BaseModel):
    answer: str


# ==================================================
# Gemini response models
# ==================================================

class VivaQuestion(BaseModel):
    question: str
    topic: str
    difficulty: str


class VivaEvaluation(BaseModel):
    correct_points: List[str] = Field(default_factory=list)
    missing_points: List[str] = Field(default_factory=list)
    suggestions: List[str] = Field(default_factory=list)
    improved_answer: str = ""
    feedback_summary: str = ""
    next_question: str = ""
    next_topic: str = ""
    next_difficulty: str = ""
    is_complete: bool = False


class VivaFinalResult(BaseModel):
    performance_categories: dict = Field(default_factory=dict)
    questions_attempted: int = 0
    questions_completed: int = 0
    topics_covered: List[str] = Field(default_factory=list)
    what_you_did_well: List[str] = Field(default_factory=list)
    topics_to_improve: List[str] = Field(default_factory=list)
    recommended_preparation: List[str] = Field(default_factory=list)


# ==================================================
# Utility
# ==================================================

def now_iso():
    return datetime.now(timezone.utc).isoformat()


def normalize(value: str) -> str:
    return str(value or "").strip().lower()


def find_project_file(project_id: str) -> Path:
    """
    Find an uploaded PDF or PPTX project document.
    Supports project IDs with or without the local- prefix.
    """
    uploads_dir = Path(__file__).resolve().parent / "uploads"

    if not uploads_dir.exists():
        raise HTTPException(
            status_code=404,
            detail="Project upload directory was not found."
        )

    project_id = str(project_id).strip()

    possible_stems = {project_id}

    if project_id.startswith("local-"):
        possible_stems.add(project_id[6:])
    else:
        possible_stems.add(f"local-{project_id}")

    supported_files = [
        *uploads_dir.glob("*.pdf"),
        *uploads_dir.glob("*.pptx"),
    ]

    for file_path in supported_files:
        if file_path.stem in possible_stems:
            return file_path

    raise HTTPException(
        status_code=404,
        detail="Project document was not found. Please upload the project again."
    )


def get_project_context(project_id: str) -> str:
    file_path = find_project_file(project_id)
    extension = file_path.suffix.lower()

    try:
        if extension == ".pdf":
            text = extract_text_from_pdf(str(file_path))
        elif extension == ".pptx":
            text = extract_text_from_pptx(str(file_path))
        else:
            text = ""
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to read the project document: {error}"
        )

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail=(
                "No readable project content was found. "
                "Please upload a project document with readable text."
            )
        )

    # Keep prompts reasonably sized.
    return text[:30000]


# ==================================================
# Gemini structured generation
# ==================================================

def generate_structured(contents, response_model):
    last_error = None

    for model_name in MODELS:

        for attempt in range(3):

            try:
                print(
                    f"[Viva Gemini] Trying {model_name} "
                    f"(attempt {attempt + 1}/3)"
                )

                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=response_model,
                    ),
                )

                if not response.text:
                    raise RuntimeError(
                        "Gemini returned an empty response."
                    )

                data = json.loads(response.text)

                result = response_model.model_validate(data)

                print(
                    f"[Viva Gemini] Success with {model_name}"
                )

                return result

            except errors.APIError as error:

                last_error = error

                print(
                    f"[Viva Gemini] API error: "
                    f"{error.code} - {error.message}"
                )

                if error.code in [429, 500, 502, 503, 504]:

                    if attempt < 2:
                        wait_time = 2 ** attempt

                        print(
                            f"[Viva Gemini] Retrying in "
                            f"{wait_time} seconds..."
                        )

                        time.sleep(wait_time)
                        continue

                break

            except Exception as error:

                last_error = error

                print(
                    f"[Viva Gemini] Unexpected error: {error}"
                )

                break

    raise RuntimeError(
        f"Viva Gemini service failed: {last_error}"
    )


# ==================================================
# Generate first / next question
# ==================================================

def generate_question(
    project_context: str,
    difficulty: str,
    interview_style: str,
    question_number: int,
) -> VivaQuestion:

    prompt = f"""
You are an expert viva examiner.

Generate ONE viva question specifically about the student's project.

PROJECT REPORT:
========================
{project_context}
========================

Question number:
{question_number}

Requested difficulty:
{difficulty}

Interview style:
{interview_style}

Rules:

- Ask only about the project.
- Do not invent technologies.
- Do not ask unrelated questions.
- Use project-specific details.
- For Academic style, focus on project fundamentals.
- For Technical style, focus on implementation and engineering decisions.
- For Industry style, focus on practical scenarios and trade-offs.
- If difficulty is mixed, choose an appropriate difficulty.
"""

    return generate_structured(
        prompt,
        VivaQuestion,
    )


# ==================================================
# Evaluate student answer
# ==================================================

def evaluate_answer(
    project_context: str,
    question: str,
    answer: str,
    question_number: int,
    total_questions: int,
    difficulty: str,
    interview_style: str,
) -> VivaEvaluation:

    prompt = f"""
You are an expert viva examiner evaluating a student's answer.

PROJECT REPORT:
========================
{project_context}
========================

CURRENT QUESTION:
{question}

STUDENT ANSWER:
{answer}

Question number:
{question_number}

Total questions:
{total_questions}

Current difficulty:
{difficulty}

Interview style:
{interview_style}

Evaluate the answer.

Return:

- correct_points
- missing_points
- suggestions
- improved_answer
- feedback_summary

Then generate the next project-specific viva question.

Important:

- Do not invent project facts.
- Identify exactly what the student understood.
- Identify important missing concepts.
- Keep feedback constructive.
- The next question should be based on the project.
- If this was the final question, set is_complete=true
  and leave next_question empty.
"""

    return generate_structured(
        prompt,
        VivaEvaluation,
    )


# ==================================================
# Final result generation
# ==================================================

def generate_final_result(
    project_context: str,
    answers: list,
    question_count: int,
) -> VivaFinalResult:

    compact_answers = json.dumps(
        answers,
        ensure_ascii=False,
    )[:30000]

    prompt = f"""
You are an expert academic viva evaluator.

Review the student's completed viva session.

PROJECT REPORT:
========================
{project_context}
========================

VIVA SESSION:
========================
{compact_answers}
========================

Generate a concise final preparation report.

Do NOT produce an arbitrary numeric score.

Instead provide qualitative categories such as:

- Strong
- Good
- Developing
- Needs Improvement

Return:

1. performance_categories
2. questions_attempted
3. questions_completed
4. topics_covered
5. what_you_did_well
6. topics_to_improve
7. recommended_preparation

Be evidence-based and specific to the project.
"""

    try:
        return generate_structured(
            prompt,
            VivaFinalResult,
        )

    except Exception as error:
        print(
            f"[Viva] Final result generation failed: {error}"
        )

        # Safe fallback
        attempted = len(answers)
        completed = len(
            [
                item for item in answers
                if not item.get("skipped")
            ]
        )

        topics = []

        for item in answers:
            topic = item.get("topic")
            if topic and topic not in topics:
                topics.append(topic)

        return VivaFinalResult(
            performance_categories={
                "Concept Understanding": "Review required",
                "Technical Depth": "Review required",
                "Project Knowledge": "Review required",
                "Answer Clarity": "Review required",
            },
            questions_attempted=attempted,
            questions_completed=completed,
            topics_covered=topics,
            what_you_did_well=[],
            topics_to_improve=[
                "Review the questions and feedback from this session."
            ],
            recommended_preparation=[
                "Revisit the architecture and technologies used in your project.",
                "Practice explaining the main design decisions.",
                "Prepare answers for project-specific technical questions.",
            ],
        )


# ==================================================
# Create Viva Session
# ==================================================

@router.post("/sessions")
def create_viva_session(data: CreateVivaRequest):

    difficulty = normalize(data.difficulty)
    interview_style = normalize(data.interview_style)

    if difficulty not in {
        "basic",
        "intermediate",
        "advanced",
        "mixed",
    }:
        raise HTTPException(
            status_code=400,
            detail="Invalid difficulty."
        )

    if interview_style not in {
        "academic",
        "technical",
        "industry",
    }:
        raise HTTPException(
            status_code=400,
            detail="Invalid interview style."
        )

    if data.question_count not in {5, 10, 15}:
        raise HTTPException(
            status_code=400,
            detail="Question count must be 5, 10, or 15."
        )

    # Make sure project exists
    project_context = get_project_context(
        data.project_id
    )

    try:
        first_question = generate_question(
            project_context=project_context,
            difficulty=difficulty,
            interview_style=interview_style,
            question_number=1,
        )

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to generate the first viva question. "
                "Please try again shortly."
            ),
        ) from error

    connection = get_db()

    cursor = connection.execute(
        """
        INSERT INTO viva_sessions (
            project_id,
            difficulty,
            question_count,
            interview_style,
            question_number,
            current_question,
            current_topic,
            current_difficulty,
            started_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data.project_id,
            difficulty,
            data.question_count,
            interview_style,
            1,
            first_question.question,
            first_question.topic,
            first_question.difficulty,
            now_iso(),
        ),
    )

    session_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return {
        "session_id": session_id,
        "project_id": data.project_id,
        "question_number": 1,
        "total_questions": data.question_count,
        "question": first_question.question,
        "topic": first_question.topic,
        "difficulty": first_question.difficulty,
        "is_complete": False,
    }


# ==================================================
# Get Current Question
# ==================================================

@router.get("/sessions/{session_id}/question")
def get_current_question(session_id: int):

    connection = get_db()

    session = connection.execute(
        """
        SELECT *
        FROM viva_sessions
        WHERE id = ?
        """,
        (session_id,),
    ).fetchone()

    connection.close()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if session["completed"]:
        return {
            "session_id": session_id,
            "question": "",
            "question_number": session["question_number"],
            "total_questions": session["question_count"],
            "is_complete": True,
        }

    return {
        "session_id": session_id,
        "question": session["current_question"],
        "current_question": session["current_question"],
        "question_number": session["question_number"],
        "total_questions": session["question_count"],
        "topic": session["current_topic"],
        "difficulty": session["current_difficulty"],
        "is_complete": False,
    }


# ==================================================
# Submit Answer
# ==================================================

@router.post("/sessions/{session_id}/answers")
def submit_viva_answer(
    session_id: int,
    data: AnswerRequest,
):

    answer = data.answer.strip()

    if not answer:
        raise HTTPException(
            status_code=400,
            detail="Please provide an answer."
        )

    connection = get_db()
    try:
        session = connection.execute(
            """
            SELECT *
            FROM viva_sessions
            WHERE id = ?
            """,
            (session_id,),
        ).fetchone()
    finally:
        connection.close()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if session["completed"]:
        raise HTTPException(
            status_code=400,
            detail="This viva session is already completed."
        )

    project_context = get_project_context(
        session["project_id"]
    )

    current_question = session["current_question"]

    try:
        evaluation = evaluate_answer(
            project_context=project_context,
            question=current_question,
            answer=answer,
            question_number=session["question_number"],
            total_questions=session["question_count"],
            difficulty=session["difficulty"],
            interview_style=session["interview_style"],
        )

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to evaluate your answer right now. "
                "Please try again shortly."
            ),
        ) from error

    should_complete = (
        evaluation.is_complete
        or session["question_number"] >= session["question_count"]
    )
    feedback_dict = evaluation.model_dump()

    # Generate the next question before opening the write transaction.
    if not should_complete:
        next_question = evaluation.next_question
        if not next_question:
            try:
                generated = generate_question(
                    project_context=project_context,
                    difficulty=evaluation.next_difficulty
                    or session["difficulty"],
                    interview_style=session["interview_style"],
                    question_number=session["question_number"] + 1,
                )
                next_question = generated.question
                next_topic = generated.topic
                next_difficulty = generated.difficulty
            except Exception as error:
                raise HTTPException(
                    status_code=503,
                    detail=(
                        "Unable to prepare the next viva question. "
                        "Please try again shortly."
                    ),
                ) from error
        else:
            next_topic = (
                evaluation.next_topic or session["current_topic"]
            )
            next_difficulty = (
                evaluation.next_difficulty
                or session["current_difficulty"]
            )
        new_question_number = session["question_number"] + 1

    # Serialize concurrent submissions: only the request for the current
    # question may insert an answer and advance/complete the session.
    with viva_write_transaction() as connection:
        current = connection.execute(
            "SELECT * FROM viva_sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
        if not current:
            raise HTTPException(
                status_code=404,
                detail="Viva session not found.",
            )
        if current["completed"]:
            raise HTTPException(
                status_code=400,
                detail="This viva session is already completed.",
            )
        if (
            current["question_number"] != session["question_number"]
            or current["current_question"] != current_question
        ):
            raise HTTPException(
                status_code=409,
                detail="This question has already been answered.",
            )

        connection.execute(
            """
            INSERT INTO viva_answers (
                session_id,
                question_number,
                question,
                answer,
                skipped,
                feedback_json,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                session["question_number"],
                current_question,
                answer,
                0,
                json.dumps(feedback_dict, ensure_ascii=False),
                now_iso(),
            ),
        )

        if should_complete:
            connection.execute(
                """
                UPDATE viva_sessions
                SET completed = 1, ended_at = ?
                WHERE id = ?
                """,
                (now_iso(), session_id),
            )
        else:
            connection.execute(
                """
                UPDATE viva_sessions
                SET question_number = ?,
                    current_question = ?,
                    current_topic = ?,
                    current_difficulty = ?
                WHERE id = ?
                """,
                (
                    new_question_number,
                    next_question,
                    next_topic,
                    next_difficulty,
                    session_id,
                ),
            )

    if should_complete:
        # The answer transaction is committed and closed before final AI work.
        connection = get_db()
        try:
            rows = connection.execute(
                """
                SELECT *
                FROM viva_answers
                WHERE session_id = ?
                ORDER BY question_number
                """,
                (session_id,),
            ).fetchall()
        finally:
            connection.close()

        answer_items = []
        for row in rows:
            try:
                feedback = json.loads(row["feedback_json"] or "{}")
            except Exception:
                feedback = {}
            answer_items.append({
                "question_number": row["question_number"],
                "question": row["question"],
                "answer": row["answer"],
                "skipped": bool(row["skipped"]),
                "topic": feedback.get("next_topic") or session["current_topic"],
                "feedback": feedback,
            })

        final_result = generate_final_result(
            project_context=project_context,
            answers=answer_items,
            question_count=session["question_count"],
        )

        with viva_write_transaction() as connection:
            connection.execute(
                """
                UPDATE viva_sessions
                SET result_json = ?
                WHERE id = ? AND result_json IS NULL
                """,
                (
                    json.dumps(final_result.model_dump(), ensure_ascii=False),
                    session_id,
                ),
            )

        return {
            "session_id": session_id,
            "question_number": session["question_number"],
            "total_questions": session["question_count"],
            "feedback": {
                "correct_points": evaluation.correct_points,
                "missing_points": evaluation.missing_points,
                "suggestions": evaluation.suggestions,
                "improved_answer": evaluation.improved_answer,
                "feedback_summary": evaluation.feedback_summary,
            },
            "is_complete": True,
            "next_question": "",
            "topic": session["current_topic"],
            "difficulty": session["current_difficulty"],
        }

    # The answer insert and next-question update committed together.

    return {
        "session_id": session_id,
        "question_number": new_question_number,
        "total_questions": session["question_count"],
        "feedback": {
            "correct_points": evaluation.correct_points,
            "missing_points": evaluation.missing_points,
            "suggestions": evaluation.suggestions,
            "improved_answer": evaluation.improved_answer,
            "feedback_summary": evaluation.feedback_summary,
        },
        "next_question": next_question,
        "topic": next_topic,
        "difficulty": next_difficulty,
        "is_complete": False,
    }


# ==================================================
# Skip Question
# ==================================================

@router.post("/sessions/{session_id}/skip")
def skip_viva_question(session_id: int):

    connection = get_db()
    try:
        session = connection.execute(
            """
            SELECT *
            FROM viva_sessions
            WHERE id = ?
            """,
            (session_id,),
        ).fetchone()
    finally:
        connection.close()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if session["completed"]:
        raise HTTPException(
            status_code=400,
            detail="This viva session is already completed."
        )

    is_final = session["question_number"] >= session["question_count"]

    if not is_final:
        project_context = get_project_context(session["project_id"])
        try:
            next_question = generate_question(
                project_context=project_context,
                difficulty=session["difficulty"],
                interview_style=session["interview_style"],
                question_number=session["question_number"] + 1,
            )
        except Exception as error:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Unable to generate the next viva question. "
                    "Please try again shortly."
                ),
            ) from error

        new_question_number = session["question_number"] + 1

    # Keep the skipped-answer insert and session advance/completion atomic.
    with viva_write_transaction() as connection:
        current = connection.execute(
            "SELECT * FROM viva_sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
        if not current:
            raise HTTPException(
                status_code=404,
                detail="Viva session not found.",
            )
        if current["completed"]:
            raise HTTPException(
                status_code=400,
                detail="This viva session is already completed.",
            )
        if (
            current["question_number"] != session["question_number"]
            or current["current_question"] != session["current_question"]
        ):
            raise HTTPException(
                status_code=409,
                detail="This question has already been answered or skipped.",
            )

        connection.execute(
            """
            INSERT INTO viva_answers (
                session_id,
                question_number,
                question,
                answer,
                skipped,
                feedback_json,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                session["question_number"],
                session["current_question"],
                "",
                1,
                "{}",
                now_iso(),
            ),
        )

        if is_final:
            connection.execute(
                """
                UPDATE viva_sessions
                SET completed = 1, ended_at = ?
                WHERE id = ?
                """,
                (now_iso(), session_id),
            )
        else:
            connection.execute(
                """
                UPDATE viva_sessions
                SET question_number = ?,
                    current_question = ?,
                    current_topic = ?,
                    current_difficulty = ?
                WHERE id = ?
                """,
                (
                    new_question_number,
                    next_question.question,
                    next_question.topic,
                    next_question.difficulty,
                    session_id,
                ),
            )

    if is_final:
        return {
            "session_id": session_id,
            "question_number": session["question_number"],
            "total_questions": session["question_count"],
            "is_complete": True,
            "next_question": "",
        }

    return {
        "session_id": session_id,
        "question_number": new_question_number,
        "total_questions": session["question_count"],
        "next_question": next_question.question,
        "question": next_question.question,
        "topic": next_question.topic,
        "difficulty": next_question.difficulty,
        "is_complete": False,
    }


# ==================================================
# Finish Session
# ==================================================

@router.post("/sessions/{session_id}/finish")
def finish_viva_session(session_id: int):

    connection = get_db()

    session = connection.execute(
        """
        SELECT *
        FROM viva_sessions
        WHERE id = ?
        """,
        (session_id,),
    ).fetchone()

    connection.close()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if not session["completed"]:

        connection = get_db()

        connection.execute(
            """
            UPDATE viva_sessions
            SET completed = 1,
                ended_at = ?
            WHERE id = ?
            """,
            (
                now_iso(),
                session_id,
            ),
        )

        connection.commit()
        connection.close()

    # Generate result if missing
    connection = get_db()

    session = connection.execute(
        """
        SELECT *
        FROM viva_sessions
        WHERE id = ?
        """,
        (session_id,),
    ).fetchone()

    connection.close()

    if not session["result_json"]:

        project_context = get_project_context(
            session["project_id"]
        )

        connection = get_db()

        rows = connection.execute(
            """
            SELECT *
            FROM viva_answers
            WHERE session_id = ?
            ORDER BY question_number
            """,
            (session_id,),
        ).fetchall()

        connection.close()

        answer_items = []

        for row in rows:

            try:
                feedback = json.loads(
                    row["feedback_json"] or "{}"
                )
            except Exception:
                feedback = {}

            answer_items.append({
                "question_number": row["question_number"],
                "question": row["question"],
                "answer": row["answer"],
                "skipped": bool(row["skipped"]),
                "feedback": feedback,
            })

        final_result = generate_final_result(
            project_context=project_context,
            answers=answer_items,
            question_count=session["question_count"],
        )

        connection = get_db()

        connection.execute(
            """
            UPDATE viva_sessions
            SET result_json = ?
            WHERE id = ?
            """,
            (
                json.dumps(
                    final_result.model_dump(),
                    ensure_ascii=False,
                ),
                session_id,
            ),
        )

        connection.commit()
        connection.close()

    return {
        "message": "Viva session finished",
        "session_id": session_id,
        "is_complete": True,
    }


# ==================================================
# Get Viva Result
# ==================================================

@router.get("/sessions/{session_id}/result")
def get_viva_result(session_id: int):

    connection = get_db()

    session = connection.execute(
        """
        SELECT *
        FROM viva_sessions
        WHERE id = ?
        """,
        (session_id,),
    ).fetchone()

    connection.close()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Viva session not found."
        )

    if not session["result_json"]:
        return {
            "session_id": session_id,
            "project_id": session["project_id"],
            "questions_attempted": 0,
            "questions_completed": 0,
            "topics_covered": [],
            "performance_categories": {},
            "what_you_did_well": [],
            "topics_to_improve": [],
            "recommended_preparation": [],
        }

    result = json.loads(
        session["result_json"]
    )

    return {
        "session_id": session_id,
        "project_id": session["project_id"],
        **result,
    }


# ==================================================
# Viva History
# ==================================================

@router.get("/sessions")
def get_viva_history():

    connection = get_db()

    rows = connection.execute(
        """
        SELECT
            id,
            project_id,
            difficulty,
            question_count,
            interview_style,
            question_number,
            completed,
            started_at,
            ended_at
        FROM viva_sessions
        ORDER BY id DESC
        """
    ).fetchall()

    connection.close()

    return [
        {
            "session_id": row["id"],
            "project_id": row["project_id"],
            "difficulty": row["difficulty"],
            "question_count": row["question_count"],
            "interview_style": row["interview_style"],
            "question_number": row["question_number"],
            "completed": bool(row["completed"]),
            "started_at": row["started_at"],
            "ended_at": row["ended_at"],
        }
        for row in rows
    ]

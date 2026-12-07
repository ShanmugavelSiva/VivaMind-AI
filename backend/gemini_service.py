import json
import os
import time

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types
from pydantic import BaseModel, Field
from typing import List


# ==================================================
# Load environment variables
# ==================================================

load_dotenv()


# ==================================================
# Gemini API key
# ==================================================

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise RuntimeError(
        "GEMINI_API_KEY is missing in backend/.env"
    )


# ==================================================
# Gemini client
# ==================================================

client = genai.Client(
    api_key=api_key
)


# ==================================================
# Gemini models
# ==================================================
# Start with the lightweight model and fall back
# to stronger models if necessary.
# ==================================================

MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
]


# ==================================================
# Structured project review schema
# ==================================================

class ProjectReview(BaseModel):

    is_software_project: bool = Field(
        description=(
            "True only if the document is a genuine software, "
            "IT, computer science, AI/ML, or engineering project."
        )
    )

    document_type: str = Field(
        description=(
            "Detected document type, such as software project report, "
            "engineering project report, aptitude worksheet, question bank, "
            "research paper, resume, study material, or other."
        )
    )

    document_reason: str = Field(
        description=(
            "Short explanation for the detected document type."
        )
    )

    summary: str = Field(
        default="",
        description=(
            "Project/document summary. If it is not a project, "
            "clearly explain that project review is not applicable."
        )
    )

    problem_statement: str = Field(
        default="",
        description="Project problem statement supported by the document."
    )

    objectives: List[str] = Field(
        default_factory=list,
        description=(
            "Actual project objectives. Never treat aptitude questions "
            "or exercises as project objectives."
        )
    )

    technologies: List[str] = Field(
        default_factory=list,
        description=(
            "Explicitly mentioned programming languages, frameworks, "
            "libraries, databases, tools, APIs, platforms, or hardware."
        )
    )

    architecture_methodology: str = Field(
        default="",
        description=(
            "System architecture, workflow, methodology, or implementation approach."
        )
    )

    strengths: List[str] = Field(
        default_factory=list,
        description="Evidence-based strengths."
    )

    weaknesses: List[str] = Field(
        default_factory=list,
        description="Evidence-based weaknesses or limitations."
    )

    missing_technical_areas: List[str] = Field(
        default_factory=list,
        description="Important missing technical areas."
    )

    improvement_suggestions: List[str] = Field(
        default_factory=list,
        description="Practical improvement suggestions."
    )

    basic_viva_questions: List[str] = Field(
        default_factory=list,
        description="Project-specific basic viva questions."
    )

    technical_viva_questions: List[str] = Field(
        default_factory=list,
        description="Project-specific technical viva questions."
    )

    advanced_viva_questions: List[str] = Field(
        default_factory=list,
        description="Project-specific advanced viva questions."
    )


# ==================================================
# Gemini structured response
# ==================================================

def generate_structured_response(contents) -> dict:

    last_error = None

    for model_name in MODELS:

        for attempt in range(3):

            try:

                print(
                    f"[Gemini] Trying {model_name} "
                    f"(attempt {attempt + 1}/3)"
                )

                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=ProjectReview,
                    ),
                )

                if not response.text:
                    raise RuntimeError(
                        "Gemini returned an empty response."
                    )

                data = json.loads(response.text)

                validated_result = (
                    ProjectReview.model_validate(data)
                )

                print(
                    f"[Gemini] Success with {model_name}"
                )

                return validated_result.model_dump()

            except errors.APIError as error:

                last_error = error

                print(
                    f"[Gemini] API error: "
                    f"{error.code} - {error.message}"
                )

                # Retry temporary errors only
                if error.code in [
                    408,
                    429,
                    500,
                    502,
                    503,
                    504,
                ]:

                    if attempt < 2:

                        wait_time = 2 ** attempt

                        print(
                            f"[Gemini] Retrying in "
                            f"{wait_time} seconds..."
                        )

                        time.sleep(wait_time)

                        continue

                # Move to next model
                break

            except Exception as error:

                last_error = error

                print(
                    f"[Gemini] Unexpected error: {error}"
                )

                break

    raise RuntimeError(
        f"All Gemini models failed. Last error: {last_error}"
    )


# ==================================================
# Project text analysis
# ==================================================

def analyze_project_text(project_text: str) -> dict:

    prompt = f"""
You are VivaMind AI, an expert academic project reviewer.

Your FIRST task is to classify the uploaded document.

Possible document types:

- Software / IT project report
- Computer science project report
- AI/ML project report
- Engineering project report
- Research project
- Aptitude worksheet
- Question bank
- Study material
- Research paper
- Resume
- Other

Set is_software_project = true ONLY if the document genuinely
describes a software, IT, computer science, AI/ML, or engineering project.

IMPORTANT:

Do NOT classify these as software projects:

- aptitude worksheets
- mathematics problems
- logical reasoning worksheets
- interview question banks
- exam papers
- generic study notes

If the document is NOT a software/engineering project:

- Set is_software_project to false.
- Identify the correct document_type.
- Explain why.
- Do not invent technologies.
- Do not invent project objectives.
- Do not convert questions into objectives.
- Keep viva question arrays empty.
- Do not fabricate architecture.

If the document IS a real project:

Analyze:

1. Project Summary
2. Problem Statement
3. Objectives
4. Technologies Used
5. System Architecture / Methodology
6. Strengths
7. Weaknesses
8. Missing Technical Areas
9. Improvement Suggestions
10. Basic Viva Questions
11. Technical Viva Questions
12. Advanced Viva Questions

Rules:

- Use only information supported by the document.
- Never invent technologies, frameworks, databases, APIs, or features.
- Make viva questions specific to the actual project.
- Keep answers concise but useful for students.
- Clearly state when information is unavailable.

DOCUMENT:
==================================================

{project_text}

==================================================
"""

    return generate_structured_response(prompt)


# ==================================================
# Direct PDF analysis
# ==================================================

def analyze_project_pdf(file_path: str) -> dict:

    print("[Gemini] Uploading PDF...")

    uploaded_file = client.files.upload(
        file=file_path
    )

    print(
        "[Gemini] PDF uploaded successfully."
    )

    prompt = """
You are VivaMind AI, an expert academic project reviewer.

Analyze the complete uploaded PDF.

First classify the document.

Possible types:

- Software / IT project report
- Computer science project report
- AI/ML project report
- Engineering project report
- Research project
- Aptitude worksheet
- Question bank
- Study material
- Research paper
- Resume
- Other

Set is_software_project = true ONLY when the document is genuinely
a software, IT, computer science, AI/ML, or engineering project.

IMPORTANT:

If this is an aptitude worksheet, mathematics worksheet,
question bank, examination paper, or study material:

- is_software_project = false
- Do not invent software technologies.
- Do not turn questions into project objectives.
- Do not invent architecture.
- Keep project-specific viva questions empty.
- Explain why project review is not applicable.

If this is a genuine project report, extract:

1. Project Summary
2. Problem Statement
3. Objectives
4. Technologies Used
5. System Architecture / Methodology
6. Strengths
7. Weaknesses
8. Missing Technical Areas
9. Improvement Suggestions
10. Basic Viva Questions
11. Technical Viva Questions
12. Advanced Viva Questions

Use only information supported by the uploaded document.

The document may contain:

- text
- images
- screenshots
- tables
- diagrams
- flowcharts
- architecture figures

Do not invent information that is not supported.

Return only structured JSON.
"""

    return generate_structured_response(
        [
            prompt,
            uploaded_file,
        ]
    )
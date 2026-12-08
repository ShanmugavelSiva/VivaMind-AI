# 🚀 VivaMind AI

### AI-Powered Project Review & Interactive Viva Practice Platform

VivaMind AI is an AI-powered web application that helps students understand, review, and prepare for their project evaluations and viva examinations.

Users can upload their project documents in PDF or PPTX format, receive AI-powered project analysis, and practice viva questions through an interactive simulation powered by Google Gemini.

---

## ✨ Features

- **AI Project Review** – Analyze uploaded project documents and generate structured project insights.
- **PDF & PPTX Upload** – Upload project reports and presentation documents.
- **Architecture & Methodology Review** – Understand the system architecture, implementation approach, and project methodology.
- **Interactive Viva Simulator** – Practice AI-generated viva questions based on project content.
- **Multiple Difficulty Levels** – Practice with different question difficulty levels.
- **Instant AI Feedback** – Receive feedback on submitted answers.
- **Viva Results** – Review performance and final evaluation.
- **User Authentication** – Signup, login, and profile management.
- **Project Management** – View and access previously uploaded projects.
- **Practice History** – Track previous viva sessions.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | CSS |
| Backend | Python, FastAPI |
| AI Integration | Google Gemini API |
| Database | SQLite |
| Document Processing | PDF Parser, python-pptx |
| API Communication | Axios, REST API |
| Development Tools | VS Code, Git, GitHub |

---

## 🏗️ System Architecture

```text
             USER
               |
               v
       REACT FRONTEND
          (Vite)
               |
               v
       FASTAPI BACKEND
               |
       +-------+--------+
       |       |        |
       v       v        v
    Gemini   Document  SQLite
      AI     Processing Database
       |       |
       +-------+
               |
               v
       AI PROJECT REVIEW
               |
               v
       VIVA SIMULATION
               |
               v
        FEEDBACK & RESULTS
```

---

## 📂 Project Structure

```text
VivaMind-AI/
│
├── backend/
│   ├── auth.py
│   ├── gemini_service.py
│   ├── main.py
│   ├── pdf_parser.py
│   ├── ppt_parser.py
│   ├── viva.py
│   └── uploads/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ShanmugavelSiva/VivaMind-AI.git

cd VivaMind-AI
```

### 2. Frontend Setup

```bash
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Configure the API URL in `.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Activate the Python virtual environment:

```bash
source .venv/bin/activate
```

Configure the Gemini API key in `backend/.env` using the environment variable expected by `gemini_service.py`.

Start the FastAPI backend:

```bash
./.venv/bin/python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 4. Access the Application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |

*Note: Install the required Python backend dependencies in your virtual environment before starting the backend. The frontend and backend must run separately.*

---

## 🔌 Key API Endpoints

### Authentication

- `POST /auth/signup`
- `POST /auth/login`
- `PUT /auth/profile`
- `PUT /auth/password`

### Project Management

- `POST /analyze-project`
- `GET /projects`
- `GET /projects/{project_id}`
- `GET /projects/{project_id}/review`

### Viva Simulator

- `POST /viva/sessions`
- `GET /viva/sessions`
- `GET /viva/sessions/{session_id}/question`
- `POST /viva/sessions/{session_id}/answers`
- `POST /viva/sessions/{session_id}/skip`
- `POST /viva/sessions/{session_id}/finish`
- `GET /viva/sessions/{session_id}/result`

---

## 🔐 Environment & Security

- Keep API keys and secrets inside local `.env` files.
- Never commit API keys, credentials, or private configuration files.
- Uploaded project documents and local database files are excluded from Git tracking.

---

## 🎯 Project Objective

The main objective of VivaMind AI is to make project evaluation preparation easier and more effective by combining AI-powered document analysis with interactive viva practice.

It helps students understand their projects, identify important concepts, improve their technical explanations, and build confidence before project reviews and viva examinations.

---

## 👨‍💻 Developed By

**Shanmugavel S**

GitHub: [@ShanmugavelSiva](https://github.com/ShanmugavelSiva)

---

⭐ If you find this project interesting, consider giving it a star!

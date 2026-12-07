# VivaMind AI

Frontend for an AI project reviewer and viva practice workspace. It expects a separately hosted FastAPI service; no backend or model keys are included here.

## Run locally

```sh
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the FastAPI origin. The example points to `http://127.0.0.1:8000`.

## Backend contract

Implemented request: `POST /analyze-project` with a multipart `file` field. The expected response includes `project_id`, `filename`, and an `analysis` object. Analysis response mapping is centralized in `src/services/projectService.js`.

The remaining service methods use placeholder paths that the backend must implement or the frontend service layer must adapt:

- Auth: `POST /auth/login`, `POST /auth/signup`, `PUT /auth/profile`, `PUT /auth/password`
- Projects: `GET /projects`, `GET /projects/{project_id}`, `GET /projects/{project_id}/review`
- Viva: `POST /viva/sessions`, `GET /viva/sessions`, `GET /viva/sessions/{session_id}/question`, `POST /viva/sessions/{session_id}/answers`, `POST /viva/sessions/{session_id}/skip`, `POST /viva/sessions/{session_id}/finish`, `GET /viva/sessions/{session_id}/result`

Gemini credentials belong only in the backend environment and are never exposed to this frontend.

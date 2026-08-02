import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException

load_dotenv(Path(__file__).parent / ".env")

# The repository imports this file as `ai_teacher_service.main`, while a Vercel
# project rooted at this directory imports it as top-level `main`.
try:
    from ai_teacher_service.schemas import ChatRequest, ChatResponse
    from ai_teacher_service import chat
except ModuleNotFoundError as exc:
    if exc.name != "ai_teacher_service":
        raise
    from schemas import ChatRequest, ChatResponse
    import chat

app = FastAPI()


def require_service_token(authorization: str | None = Header(default=None)):
    """Require backend-to-agent authentication when a token is configured."""
    configured_token = os.environ.get("AGENT_SERVICE_TOKEN")
    if not configured_token:
        return

    expected = f"Bearer {configured_token}"
    if authorization is None or not secrets.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail={"error": "unauthorized"})


@app.get("/health")
def health_endpoint():
    return {"status": "ok", "service": "ai-teacher"}


@app.post(
    "/chat",
    response_model=ChatResponse,
    dependencies=[Depends(require_service_token)],
)
def chat_endpoint(body: ChatRequest):
    if body.trigger == "question" and not body.message:
        raise HTTPException(status_code=400, detail={"error": "invalid_request"})
    if body.trigger == "proactive_pause" and (
        body.windowStart is None or body.windowEnd is None
    ):
        raise HTTPException(status_code=400, detail={"error": "invalid_request"})

    try:
        client = chat.get_openai_client()
        reply = chat.get_ai_reply(
            client,
            transcript=[line.model_dump() for line in body.transcript],
            history=[h.model_dump() for h in body.history],
            trigger=body.trigger,
            message=body.message,
            window_start=body.windowStart,
            window_end=body.windowEnd,
            language=body.language,
            org_context=body.orgContext,
            course_title=body.courseTitle,
            persona=body.persona,
            teaching_notes=body.teachingNotes,
        )
    except Exception:
        raise HTTPException(status_code=502, detail={"error": "ai_unavailable"})
    return {"reply": reply}

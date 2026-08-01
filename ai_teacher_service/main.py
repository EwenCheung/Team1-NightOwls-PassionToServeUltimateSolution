from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

load_dotenv(Path(__file__).parent / ".env")

from ai_teacher_service.schemas import ChatRequest, ChatResponse
from ai_teacher_service import chat

app = FastAPI()


@app.post("/chat", response_model=ChatResponse)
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

from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException

load_dotenv(Path(__file__).parent / ".env")

from ai_teacher_service.schemas import (
    ChatRequest,
    ChatResponse,
    CoursesResponse,
    TranscriptRequest,
    TranscriptResponse,
)
from ai_teacher_service.courses import get_courses
from ai_teacher_service import chat, transcript

app = FastAPI()


@app.get("/courses", response_model=CoursesResponse)
def list_courses():
    return {"courses": get_courses()}


@app.post("/transcript", response_model=TranscriptResponse)
def get_transcript_endpoint(body: TranscriptRequest):
    try:
        lines = transcript.fetch_transcript(body.youtubeVideoId)
    except transcript.VideoNotFoundError:
        raise HTTPException(status_code=404, detail={"error": "video_not_found"})
    except transcript.NoCaptionsError:
        raise HTTPException(status_code=422, detail={"error": "no_captions"})
    return {"videoId": body.youtubeVideoId, "transcript": lines}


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
        )
    except Exception:
        raise HTTPException(status_code=502, detail={"error": "ai_unavailable"})
    return {"reply": reply}

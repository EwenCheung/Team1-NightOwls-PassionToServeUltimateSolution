from typing import Literal, Optional

from pydantic import BaseModel


# Matches the shape returned by Node's backend/helpers/youtubeTranscript.js
# (getTranscriptSegments) — the frontend fetches transcript segments from
# the Express/Node backend, not from this service, and sends them here as
# part of a /chat request.
class TranscriptLine(BaseModel):
    start: float
    duration: float
    text: str


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    transcript: list[TranscriptLine]
    history: list[ChatMessage]
    trigger: Literal["question", "proactive_pause", "proactive_end"]
    message: Optional[str] = None
    windowStart: Optional[float] = None
    windowEnd: Optional[float] = None
    language: str


class ChatResponse(BaseModel):
    reply: str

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

    # Teaching context, attached by Node's ai-teacher.controller.js from
    # ai_settings and the course's own row. This service deliberately has no
    # database connection — the Node proxy is already the single point every
    # chat request passes through, so it does the lookup and hands the result
    # over as plain optional fields.
    #
    # All optional: with none of them set the teacher behaves exactly as it did
    # before they existed, which is what keeps this safe to deploy independently
    # of the Node side.
    orgContext: Optional[str] = None      # who the nonprofit is and who it serves
    courseTitle: Optional[str] = None     # what is being taught
    persona: Optional[str] = None         # who the teacher should be for this course
    teachingNotes: Optional[str] = None   # how to teach THIS subject


class ChatResponse(BaseModel):
    reply: str

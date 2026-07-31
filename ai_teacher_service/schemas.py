from typing import Literal, Optional

from pydantic import BaseModel


class Course(BaseModel):
    id: str
    title: str
    youtubeVideoId: str


class CoursesResponse(BaseModel):
    courses: list[Course]


class TranscriptRequest(BaseModel):
    youtubeVideoId: str


class TranscriptLine(BaseModel):
    start: float
    duration: float
    text: str


class TranscriptResponse(BaseModel):
    videoId: str
    transcript: list[TranscriptLine]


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

from fastapi import FastAPI, HTTPException

from ai_teacher_service.schemas import (
    CoursesResponse,
    TranscriptRequest,
    TranscriptResponse,
)
from ai_teacher_service.courses import get_courses
from ai_teacher_service import transcript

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

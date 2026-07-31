from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    NoTranscriptFound,
    TranscriptsDisabled,
    VideoUnavailable,
)


class NoCaptionsError(Exception):
    pass


class VideoNotFoundError(Exception):
    pass


def fetch_transcript(video_id: str) -> list[dict]:
    try:
        fetched = YouTubeTranscriptApi().fetch(video_id)
    except VideoUnavailable as exc:
        raise VideoNotFoundError(video_id) from exc
    except (TranscriptsDisabled, NoTranscriptFound) as exc:
        raise NoCaptionsError(video_id) from exc
    return fetched.to_raw_data()

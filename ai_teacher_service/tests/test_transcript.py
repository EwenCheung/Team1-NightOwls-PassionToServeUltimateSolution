import pytest
from youtube_transcript_api._errors import TranscriptsDisabled, VideoUnavailable

from ai_teacher_service.transcript import (
    fetch_transcript,
    NoCaptionsError,
    VideoNotFoundError,
)


class _FakeFetchedTranscript:
    def __init__(self, raw):
        self._raw = raw

    def to_raw_data(self):
        return self._raw


def test_fetch_transcript_returns_normalized_lines(monkeypatch):
    raw = [
        {"start": 0.0, "duration": 2.5, "text": "Hello there"},
        {"start": 2.5, "duration": 3.0, "text": "Welcome to the lesson"},
    ]
    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.fetch",
        lambda self, video_id: _FakeFetchedTranscript(raw),
    )
    result = fetch_transcript("abc123")
    assert result == raw


def test_fetch_transcript_raises_no_captions_when_disabled(monkeypatch):
    def raise_disabled(self, video_id):
        raise TranscriptsDisabled(video_id)

    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.fetch",
        raise_disabled,
    )
    with pytest.raises(NoCaptionsError):
        fetch_transcript("abc123")


def test_fetch_transcript_raises_video_not_found_when_unavailable(monkeypatch):
    def raise_unavailable(self, video_id):
        raise VideoUnavailable(video_id)

    monkeypatch.setattr(
        "ai_teacher_service.transcript.YouTubeTranscriptApi.fetch",
        raise_unavailable,
    )
    with pytest.raises(VideoNotFoundError):
        fetch_transcript("abc123")

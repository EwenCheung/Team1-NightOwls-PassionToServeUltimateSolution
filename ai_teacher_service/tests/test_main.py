from fastapi.testclient import TestClient

from ai_teacher_service.main import app
from ai_teacher_service import transcript as transcript_module

client = TestClient(app)


def test_get_courses_endpoint_returns_seeded_courses():
    response = client.get("/courses")
    assert response.status_code == 200
    body = response.json()
    assert "courses" in body
    assert len(body["courses"]) >= 1
    assert set(body["courses"][0].keys()) == {"id", "title", "youtubeVideoId"}


def test_post_transcript_returns_lines_on_success(monkeypatch):
    monkeypatch.setattr(
        transcript_module,
        "fetch_transcript",
        lambda video_id: [{"start": 0.0, "duration": 1.0, "text": "hi"}],
    )
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 200
    body = response.json()
    assert body["videoId"] == "abc123"
    assert body["transcript"] == [{"start": 0.0, "duration": 1.0, "text": "hi"}]


def test_post_transcript_returns_422_when_no_captions(monkeypatch):
    def raise_no_captions(video_id):
        raise transcript_module.NoCaptionsError(video_id)

    monkeypatch.setattr(transcript_module, "fetch_transcript", raise_no_captions)
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 422
    assert response.json()["detail"] == {"error": "no_captions"}


def test_post_transcript_returns_404_when_video_not_found(monkeypatch):
    def raise_not_found(video_id):
        raise transcript_module.VideoNotFoundError(video_id)

    monkeypatch.setattr(transcript_module, "fetch_transcript", raise_not_found)
    response = client.post("/transcript", json={"youtubeVideoId": "abc123"})
    assert response.status_code == 404
    assert response.json()["detail"] == {"error": "video_not_found"}

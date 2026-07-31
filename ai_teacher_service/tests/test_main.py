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


from ai_teacher_service import chat as chat_module


class FakeCompletions:
    def create(self, model, messages):
        class _Choice:
            class _Message:
                content = "This is a fake AI reply."

            message = _Message()

        class _Response:
            choices = [_Choice()]

        return _Response()


class FakeOpenAIClient:
    chat = type("Chat", (), {"completions": FakeCompletions()})()


def test_post_chat_returns_reply_for_question(monkeypatch):
    monkeypatch.setattr(chat_module, "get_openai_client", lambda: FakeOpenAIClient())
    response = client.post(
        "/chat",
        json={
            "transcript": [{"start": 0.0, "duration": 1.0, "text": "hi"}],
            "history": [],
            "trigger": "question",
            "message": "what is this video about?",
            "language": "en",
        },
    )
    assert response.status_code == 200
    assert response.json() == {"reply": "This is a fake AI reply."}


def test_post_chat_returns_400_when_question_missing_message():
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "question",
            "language": "en",
        },
    )
    assert response.status_code == 400
    assert response.json()["detail"] == {"error": "invalid_request"}


def test_post_chat_returns_400_when_proactive_pause_missing_window():
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "proactive_pause",
            "language": "en",
        },
    )
    assert response.status_code == 400
    assert response.json()["detail"] == {"error": "invalid_request"}


def test_post_chat_returns_502_when_openai_call_fails(monkeypatch):
    class BrokenCompletions:
        def create(self, model, messages):
            raise RuntimeError("upstream failure")

    class BrokenClient:
        chat = type("Chat", (), {"completions": BrokenCompletions()})()

    monkeypatch.setattr(chat_module, "get_openai_client", lambda: BrokenClient())
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "proactive_end",
            "language": "en",
        },
    )
    assert response.status_code == 502
    assert response.json()["detail"] == {"error": "ai_unavailable"}

from fastapi.testclient import TestClient

from ai_teacher_service.main import app
from ai_teacher_service import chat as chat_module

client = TestClient(app)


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


def test_health_returns_service_status():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "ai-teacher"}


def test_chat_requires_service_token_when_configured(monkeypatch):
    monkeypatch.setenv("AGENT_SERVICE_TOKEN", "test-service-token")
    response = client.post(
        "/chat",
        json={
            "transcript": [],
            "history": [],
            "trigger": "question",
            "message": "hello",
            "language": "en",
        },
    )
    assert response.status_code == 401
    assert response.json()["detail"] == {"error": "unauthorized"}


def test_chat_accepts_configured_service_token(monkeypatch):
    monkeypatch.setenv("AGENT_SERVICE_TOKEN", "test-service-token")
    monkeypatch.setattr(chat_module, "get_openai_client", lambda: FakeOpenAIClient())
    response = client.post(
        "/chat",
        headers={"Authorization": "Bearer test-service-token"},
        json={
            "transcript": [],
            "history": [],
            "trigger": "question",
            "message": "hello",
            "language": "en",
        },
    )
    assert response.status_code == 200
    assert response.json() == {"reply": "This is a fake AI reply."}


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

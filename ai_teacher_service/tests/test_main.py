from fastapi.testclient import TestClient

from ai_teacher_service.main import app

client = TestClient(app)


def test_get_courses_endpoint_returns_seeded_courses():
    response = client.get("/courses")
    assert response.status_code == 200
    body = response.json()
    assert "courses" in body
    assert len(body["courses"]) >= 1
    assert set(body["courses"][0].keys()) == {"id", "title", "youtubeVideoId"}

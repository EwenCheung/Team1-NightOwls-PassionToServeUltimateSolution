"""Seed course catalog. Placeholder demo data — swap for real
Passion to Serve course content once an operator-facing catalog exists."""

_SEED_COURSES = [
    {
        "id": "demo-course-1",
        "title": "Demo Course: AI Teacher Walkthrough",
        "youtubeVideoId": "dQw4w9WgXcQ",
    },
]


def get_courses() -> list[dict]:
    return list(_SEED_COURSES)

from ai_teacher_service.courses import get_courses


def test_get_courses_returns_nonempty_list_of_course_dicts():
    courses = get_courses()
    assert isinstance(courses, list)
    assert len(courses) >= 1
    for course in courses:
        assert set(course.keys()) == {"id", "title", "youtubeVideoId"}
        assert isinstance(course["id"], str) and course["id"]
        assert isinstance(course["title"], str) and course["title"]
        assert isinstance(course["youtubeVideoId"], str) and course["youtubeVideoId"]


def test_get_courses_ids_are_unique():
    courses = get_courses()
    ids = [c["id"] for c in courses]
    assert len(ids) == len(set(ids))

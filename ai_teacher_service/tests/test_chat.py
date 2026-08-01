from ai_teacher_service.chat import DEFAULT_PERSONA, window_transcript, build_messages

TRANSCRIPT = [
    {"start": 0.0, "duration": 5.0, "text": "Intro line"},
    {"start": 10.0, "duration": 5.0, "text": "Middle line"},
    {"start": 20.0, "duration": 5.0, "text": "End line"},
]


def test_window_transcript_filters_by_start_time():
    result = window_transcript(TRANSCRIPT, start=5.0, end=25.0)
    assert result == TRANSCRIPT[1:]


def test_window_transcript_empty_when_no_lines_in_range():
    result = window_transcript(TRANSCRIPT, start=100.0, end=200.0)
    assert result == []


def test_build_messages_for_question_includes_full_transcript_and_message():
    history = [{"role": "user", "content": "earlier question"}]
    messages = build_messages(
        TRANSCRIPT, history, "question", "what is this about?", None, None, "en"
    )
    assert messages[0]["role"] == "system"
    assert "Intro line" in messages[0]["content"]
    assert "End line" in messages[0]["content"]
    assert messages[1] == {"role": "user", "content": "earlier question"}
    assert messages[-1] == {"role": "user", "content": "what is this about?"}


def test_build_messages_for_proactive_pause_windows_transcript():
    messages = build_messages(TRANSCRIPT, [], "proactive_pause", None, 0.0, 8.0, "en")
    assert "Intro line" in messages[0]["content"]
    assert "Middle line" not in messages[0]["content"]
    assert "End line" not in messages[0]["content"]


def test_build_messages_for_proactive_end_includes_full_transcript():
    messages = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "en")
    assert "Intro line" in messages[0]["content"]
    assert "Middle line" in messages[0]["content"]
    assert "End line" in messages[0]["content"]


def test_build_messages_uses_requested_language_in_instruction():
    messages = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "zh")
    assert "zh" in messages[0]["content"]


# ── Teaching profile ──────────────────────────────────────────────────────
# Attached by Node's ai-teacher.controller.js from ai_settings and the course
# row; this service never reads a database. All fields are optional, and the
# no-profile case must stay byte-for-byte what it was before they existed.


def test_build_messages_falls_back_to_default_persona():
    messages = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "en")
    assert messages[0]["content"].startswith(DEFAULT_PERSONA)


def test_build_messages_uses_course_persona_instead_of_default():
    messages = build_messages(
        TRANSCRIPT, [], "proactive_end", None, None, None, "en",
        persona="You are a patient teacher at a Singapore community centre.",
    )
    content = messages[0]["content"]
    assert content.startswith("You are a patient teacher at a Singapore community centre.")
    assert DEFAULT_PERSONA not in content


def test_build_messages_includes_teaching_notes_before_the_transcript():
    messages = build_messages(
        TRANSCRIPT, [], "proactive_end", None, None, None, "en",
        teaching_notes="Define every technical word before using it.",
    )
    content = messages[0]["content"]
    assert "Define every technical word before using it." in content
    # Notes are instructions about HOW to teach, so they have to frame the
    # material rather than trail it.
    assert content.index("Define every technical word") < content.index("Intro line")


def test_build_messages_includes_org_context_and_course_title():
    messages = build_messages(
        TRANSCRIPT, [], "proactive_end", None, None, None, "en",
        org_context="Passion to Serve runs courses for migrant workers.",
        course_title="Computer Basics",
    )
    content = messages[0]["content"]
    assert "Passion to Serve runs courses for migrant workers." in content
    assert "Computer Basics" in content


def test_build_messages_ignores_blank_teaching_profile_fields():
    """Empty strings must behave like absent, or a cleared textarea would add
    an empty labelled section to every prompt."""
    plain = build_messages(TRANSCRIPT, [], "proactive_end", None, None, None, "en")
    blank = build_messages(
        TRANSCRIPT, [], "proactive_end", None, None, None, "en",
        org_context="   ", course_title="", persona="  ", teaching_notes="",
    )
    assert blank[0]["content"] == plain[0]["content"]

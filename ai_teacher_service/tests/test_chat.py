from ai_teacher_service.chat import window_transcript, build_messages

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

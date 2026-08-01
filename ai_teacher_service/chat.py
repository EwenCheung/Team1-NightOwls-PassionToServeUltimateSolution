import os

from openai import OpenAI

DEFAULT_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

_client: OpenAI | None = None


def get_openai_client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    return _client


def window_transcript(transcript: list[dict], start: float, end: float) -> list[dict]:
    return [line for line in transcript if start <= line["start"] < end]


def _format_transcript(lines: list[dict]) -> str:
    return "\n".join(f"[{line['start']:.0f}s] {line['text']}" for line in lines)


DEFAULT_PERSONA = "You are a friendly, patient AI teacher helping an adult learner understand a video."


def build_messages(
    transcript: list[dict],
    history: list[dict],
    trigger: str,
    message: str | None,
    window_start: float | None,
    window_end: float | None,
    language: str,
    org_context: str | None = None,
    course_title: str | None = None,
    persona: str | None = None,
    teaching_notes: str | None = None,
) -> list[dict]:
    if trigger == "proactive_pause":
        segment = window_transcript(transcript, window_start, window_end)
        instruction = (
            f"The student just watched this part of the video. Proactively "
            f"explain it conversationally in {language}, like a teacher, in "
            f"2-4 sentences."
        )
        context = _format_transcript(segment)
    elif trigger == "proactive_end":
        instruction = (
            f"The student just finished the whole video. Give a short recap "
            f"in {language}, in 3-5 sentences."
        )
        context = _format_transcript(transcript)
    elif trigger == "question":
        instruction = (
            f"Answer the student's question in {language}, using the "
            f"transcript as context. Be conversational and clear, like a "
            f"teacher."
        )
        context = _format_transcript(transcript)
    else:
        raise ValueError(f"unknown trigger: {trigger}")

    # Built as blocks so that a course with no teaching profile produces
    # exactly the prompt this service used before profiles existed — the
    # persona line, the transcript, the instruction. Everything else only
    # appears when the Node proxy actually attached it.
    #
    # Teaching notes sit AFTER the persona and BEFORE the transcript: they are
    # instructions about how to teach, so they should frame the material rather
    # than trail it.
    blocks = [persona.strip() if persona and persona.strip() else DEFAULT_PERSONA]

    if org_context and org_context.strip():
        blocks.append(f"About the organisation running this course:\n{org_context.strip()}")

    if course_title and course_title.strip():
        blocks.append(f'The learner is taking the course "{course_title.strip()}".')

    if teaching_notes and teaching_notes.strip():
        blocks.append(f"How to teach this particular course:\n{teaching_notes.strip()}")

    blocks.append(f"Video transcript:\n{context}")
    blocks.append(instruction)

    system_prompt = "\n\n".join(blocks)
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    if trigger == "question":
        messages.append({"role": "user", "content": message})
    return messages


def get_ai_reply(
    client: OpenAI,
    transcript: list[dict],
    history: list[dict],
    trigger: str,
    message: str | None,
    window_start: float | None,
    window_end: float | None,
    language: str,
    org_context: str | None = None,
    course_title: str | None = None,
    persona: str | None = None,
    teaching_notes: str | None = None,
) -> str:
    messages = build_messages(
        transcript,
        history,
        trigger,
        message,
        window_start,
        window_end,
        language,
        org_context=org_context,
        course_title=course_title,
        persona=persona,
        teaching_notes=teaching_notes,
    )
    response = client.chat.completions.create(model=DEFAULT_MODEL, messages=messages)
    return response.choices[0].message.content

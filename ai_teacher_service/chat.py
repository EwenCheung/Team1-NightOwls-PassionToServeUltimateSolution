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


def build_messages(
    transcript: list[dict],
    history: list[dict],
    trigger: str,
    message: str | None,
    window_start: float | None,
    window_end: float | None,
    language: str,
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

    system_prompt = (
        "You are a friendly, patient AI teacher helping an adult learner "
        f"understand a video.\n\nVideo transcript:\n{context}\n\n{instruction}"
    )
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
) -> str:
    messages = build_messages(
        transcript, history, trigger, message, window_start, window_end, language
    )
    response = client.chat.completions.create(model=DEFAULT_MODEL, messages=messages)
    return response.choices[0].message.content

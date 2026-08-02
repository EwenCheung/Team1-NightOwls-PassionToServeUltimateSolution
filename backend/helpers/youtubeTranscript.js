import {
  YoutubeTranscript,
  YoutubeTranscriptNotAvailableLanguageError,
} from "youtube-transcript";

export class TranscriptUnavailableError extends Error {}

export function isTranscriptUnavailableError(error) {
  return error instanceof TranscriptUnavailableError;
}

// youtube-transcript 1.3.x can return srv3 timestamps in milliseconds while
// its classic XML parser returns seconds. The AI teacher compares these values
// with the YouTube player's currentTime (seconds), so normalize the whole track
// based on its typical caption duration.
export function normalizeTranscriptSegments(segments) {
  const durations = segments
    .map((segment) => Number(segment.duration))
    .filter((duration) => Number.isFinite(duration) && duration > 0)
    .sort((a, b) => a - b);
  const medianDuration = durations[Math.floor(durations.length / 2)] ?? 0;
  const divisor = medianDuration > 100 ? 1000 : 1;

  return segments.map((segment) => ({
    start: Number(segment.offset) / divisor,
    duration: Number(segment.duration) / divisor,
    text: segment.text,
  }));
}

// Fetches the caption/transcript segments for a YouTube video, with
// timing intact ({ start, duration, text } per line). No API key needed —
// reads the same caption track the YouTube player uses. Throws if the
// video has no captions available; callers should treat that as a normal
// "can't do this for this video" case (no notes / no AI teacher chat),
// not a crash.
export async function getTranscriptSegments(
  youtubeVideoId,
  { language = "en", allowLanguageFallback = true } = {},
) {
  let segments;
  try {
    segments = await YoutubeTranscript.fetchTranscript(youtubeVideoId, { lang: language });
  } catch (error) {
    if (!(allowLanguageFallback && error instanceof YoutubeTranscriptNotAvailableLanguageError)) {
      throw error;
    }
    segments = await YoutubeTranscript.fetchTranscript(youtubeVideoId);
  }

  if (!segments || segments.length === 0) {
    throw new TranscriptUnavailableError("No transcript available for this video.");
  }
  return normalizeTranscriptSegments(segments);
}

// Same source, joined into one text blob — what AI note/quiz generation
// needs (no timing, just the words).
export async function getTranscriptText(youtubeVideoId) {
  const segments = await getTranscriptSegments(youtubeVideoId);
  return segments.map((s) => s.text).join(" ");
}

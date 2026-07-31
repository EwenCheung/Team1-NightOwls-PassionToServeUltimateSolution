import { YoutubeTranscript } from "youtube-transcript";

// Fetches the caption/transcript segments for a YouTube video, with
// timing intact ({ start, duration, text } per line). No API key needed —
// reads the same caption track the YouTube player uses. Throws if the
// video has no captions available; callers should treat that as a normal
// "can't do this for this video" case (no notes / no AI teacher chat),
// not a crash.
export async function getTranscriptSegments(youtubeVideoId) {
  const segments = await YoutubeTranscript.fetchTranscript(youtubeVideoId);
  if (!segments || segments.length === 0) {
    throw new Error("No transcript available for this video.");
  }
  return segments.map((s) => ({ start: s.offset, duration: s.duration, text: s.text }));
}

// Same source, joined into one text blob — what AI note/quiz generation
// needs (no timing, just the words).
export async function getTranscriptText(youtubeVideoId) {
  const segments = await getTranscriptSegments(youtubeVideoId);
  return segments.map((s) => s.text).join(" ");
}

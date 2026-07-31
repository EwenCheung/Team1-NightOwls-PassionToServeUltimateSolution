import { YoutubeTranscript } from "youtube-transcript";

// Fetches the caption/transcript text for a YouTube video. No API key
// needed — reads the same caption track the YouTube player uses.
// Throws if the video has no captions available, callers should treat
// that as a normal "can't generate notes for this one" case, not a crash.
export async function getTranscriptText(youtubeVideoId) {
  const segments = await YoutubeTranscript.fetchTranscript(youtubeVideoId);
  if (!segments || segments.length === 0) {
    throw new Error("No transcript available for this video.");
  }
  return segments.map((s) => s.text).join(" ");
}

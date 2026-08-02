import test from "node:test";
import assert from "node:assert/strict";
import {
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptTooManyRequestError,
} from "youtube-transcript";
import {
  TranscriptUnavailableError,
  isTranscriptUnavailableError,
  normalizeTranscriptSegments,
} from "./youtubeTranscript.js";

test("classifies only a confirmed empty transcript as unavailable", () => {
  assert.equal(isTranscriptUnavailableError(new TranscriptUnavailableError()), true);
  // On cloud hosts, YouTube frequently returns a bot-check response that this
  // dependency mislabels as DisabledError. Do not tell learners captions are
  // absent when the upstream request was inconclusive.
  assert.equal(isTranscriptUnavailableError(new YoutubeTranscriptDisabledError("video")), false);
});

test("does not classify transient upstream failures as missing captions", () => {
  assert.equal(isTranscriptUnavailableError(new YoutubeTranscriptTooManyRequestError("video")), false);
  assert.equal(isTranscriptUnavailableError(new Error("network unavailable")), false);
});

test("normalizes millisecond transcript timestamps to seconds", () => {
  assert.deepEqual(
    normalizeTranscriptSegments([
      { offset: 18160, duration: 5040, text: "Hello" },
      { offset: 23200, duration: 3280, text: "World" },
    ]),
    [
      { start: 18.16, duration: 5.04, text: "Hello" },
      { start: 23.2, duration: 3.28, text: "World" },
    ],
  );
});

test("keeps transcript timestamps that are already in seconds", () => {
  assert.deepEqual(
    normalizeTranscriptSegments([
      { offset: 1.5, duration: 4.2, text: "Hello" },
      { offset: 5.7, duration: 2.1, text: "World" },
    ]),
    [
      { start: 1.5, duration: 4.2, text: "Hello" },
      { start: 5.7, duration: 2.1, text: "World" },
    ],
  );
});

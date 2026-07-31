import test from "node:test";
import assert from "node:assert/strict";
import {
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptTooManyRequestError,
} from "youtube-transcript";
import {
  TranscriptUnavailableError,
  isTranscriptUnavailableError,
} from "./youtubeTranscript.js";

test("classifies explicit missing-caption errors as unavailable transcripts", () => {
  assert.equal(isTranscriptUnavailableError(new TranscriptUnavailableError()), true);
  assert.equal(isTranscriptUnavailableError(new YoutubeTranscriptDisabledError("video")), true);
  assert.equal(isTranscriptUnavailableError(new YoutubeTranscriptNotAvailableError("video")), true);
});

test("does not classify transient upstream failures as missing captions", () => {
  assert.equal(isTranscriptUnavailableError(new YoutubeTranscriptTooManyRequestError("video")), false);
  assert.equal(isTranscriptUnavailableError(new Error("network unavailable")), false);
});

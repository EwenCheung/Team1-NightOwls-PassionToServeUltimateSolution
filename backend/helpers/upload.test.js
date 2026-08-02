import test from "node:test";
import assert from "node:assert/strict";

import { hasAllowedPhotoSignature } from "./upload.js";

test("accepts JPEG magic bytes", () => {
  assert.equal(
    hasAllowedPhotoSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
    true
  );
});

test("accepts PNG magic bytes", () => {
  assert.equal(
    hasAllowedPhotoSignature(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    ),
    true
  );
});

test("accepts GIF and WEBP magic bytes", () => {
  assert.equal(hasAllowedPhotoSignature(Buffer.from("GIF89a000000")), true);
  assert.equal(hasAllowedPhotoSignature(Buffer.from("RIFF0000WEBP")), true);
});

test("rejects executable or renamed text content", () => {
  assert.equal(hasAllowedPhotoSignature(Buffer.from("#!/bin/sh\nrm")), false);
  assert.equal(hasAllowedPhotoSignature(Buffer.from("not really a png file")), false);
});

test("rejects missing and truncated buffers", () => {
  assert.equal(hasAllowedPhotoSignature(null), false);
  assert.equal(hasAllowedPhotoSignature(Buffer.from([0xff, 0xd8, 0xff])), false);
});

import test from "node:test";
import assert from "node:assert/strict";

import { buildDemoBlog, getEventTiming, normaliseDraft } from "./aiBlog.js";

test("normaliseDraft converts model drift into the stored body shape", () => {
  const draft = normaliseDraft(
    {
      title: "  A day together  ",
      intro: " Welcome. ",
      body: [
        "A shared activity.",
        { heading: "People", content: "Everyone worked together." },
        { heading: "Empty", paragraphs: ["", 42] },
      ],
      closing: " Join next time. ",
    },
    {},
    3
  );

  assert.deepEqual(draft, {
    title: "A day together",
    intro: "Welcome.",
    body: [
      { heading: "", paragraphs: ["A shared activity."] },
      { heading: "People", paragraphs: ["Everyone worked together."] },
    ],
    closing: "Join next time.",
    photoCount: 3,
  });
});

test("normaliseDraft supplies a title and respects the database limit", () => {
  const fallback = normaliseDraft({}, { title: "Community cooking" });
  assert.equal(fallback.title, "Community cooking");

  const long = normaliseDraft({ title: "x".repeat(140) });
  assert.ok(long.title.length <= 120);
  assert.match(long.title, /…$/);
});

test("buildDemoBlog is an honest, deterministic MVP fallback", () => {
  const draft = buildDemoBlog(
    { title: "Community cooking", location: "Geylang", description: "We cooked together." },
    3
  );

  assert.equal(draft.generationMode, "demo");
  assert.match(draft.title, /Community cooking/);
  assert.match(draft.intro, /Geylang/);
  assert.match(draft.body[1].paragraphs[0], /3 photos/);
});

test("event timing keeps drafts truthful before, during and after an event", () => {
  const now = new Date("2026-08-02T12:00:00Z");
  assert.equal(
    getEventTiming({ start_ts: "2026-08-03T10:00:00Z", end_ts: "2026-08-03T12:00:00Z" }, now),
    "upcoming"
  );
  assert.equal(
    getEventTiming({ start_ts: "2026-08-02T10:00:00Z", end_ts: "2026-08-02T14:00:00Z" }, now),
    "in progress"
  );
  assert.equal(
    getEventTiming({ start_ts: "2026-08-01T10:00:00Z", end_ts: "2026-08-01T12:00:00Z" }, now),
    "completed"
  );
});

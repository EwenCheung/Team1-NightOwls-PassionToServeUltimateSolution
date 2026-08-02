import assert from "node:assert/strict";
import test from "node:test";

import {
  AUDIENCES,
  EVENT_SCOPED_AUDIENCES,
  VALID_AUDIENCES,
  isEventScoped,
  normaliseAudience,
} from "./announcementAudiences.js";

test("event_people is a valid event-scoped audience", () => {
  assert.equal(AUDIENCES.EVENT_PEOPLE, "event_people");
  assert.ok(VALID_AUDIENCES.includes(AUDIENCES.EVENT_PEOPLE));
  assert.ok(EVENT_SCOPED_AUDIENCES.includes(AUDIENCES.EVENT_PEOPLE));
  assert.equal(isEventScoped(AUDIENCES.EVENT_PEOPLE), true);
});

test("normaliseAudience preserves the combined event audience", () => {
  assert.equal(normaliseAudience(" Event_People "), AUDIENCES.EVENT_PEOPLE);
});

test("legacy audience values still normalise to participant audiences", () => {
  assert.equal(normaliseAudience("All"), AUDIENCES.ALL_BENEFICIARIES);
  assert.equal(normaliseAudience("Participants"), AUDIENCES.EVENT_PARTICIPANTS);
});

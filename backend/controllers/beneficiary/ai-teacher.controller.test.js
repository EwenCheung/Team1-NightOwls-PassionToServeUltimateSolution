import { test, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import * as aiTeacherController from "./ai-teacher.controller.js";

function makeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

let originalFetch;

beforeEach(() => {
  originalFetch = global.fetch;
});

afterEach(() => {
  global.fetch = originalFetch;
});

test("getCourses forwards to the Python service and passes through the response", async () => {
  global.fetch = mock.fn(async (url, init) => {
    assert.equal(url, "http://localhost:8000/courses");
    assert.equal(init.method, "GET");
    return {
      status: 200,
      json: async () => ({ courses: [{ id: "c1", title: "Course 1", youtubeVideoId: "abc" }] }),
    };
  });

  const req = { method: "GET", body: {} };
  const res = makeRes();
  await aiTeacherController.getCourses(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { courses: [{ id: "c1", title: "Course 1", youtubeVideoId: "abc" }] });
});

test("postChat forwards the request body as JSON and passes through status + body", async () => {
  global.fetch = mock.fn(async (url, init) => {
    assert.equal(url, "http://localhost:8000/chat");
    assert.equal(init.method, "POST");
    assert.equal(init.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(init.body), {
      trigger: "question",
      message: "hi",
      transcript: [],
      history: [],
      language: "en",
    });
    return { status: 200, json: async () => ({ reply: "hello!" }) };
  });

  const req = {
    method: "POST",
    body: { trigger: "question", message: "hi", transcript: [], history: [], language: "en" },
  };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { reply: "hello!" });
});

test("postChat passes through a non-2xx status and error body from the Python service", async () => {
  global.fetch = mock.fn(async () => ({
    status: 502,
    json: async () => ({ error: "ai_unavailable" }),
  }));

  const req = { method: "POST", body: {} };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: "ai_unavailable" });
});

test("getTranscript returns 502 ai_unavailable when the Python service is unreachable", async () => {
  global.fetch = mock.fn(async () => {
    throw new Error("connection refused");
  });

  const req = { method: "POST", body: { youtubeVideoId: "abc" } };
  const res = makeRes();
  await aiTeacherController.getTranscript(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: "ai_unavailable" });
});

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
let originalServiceToken;

beforeEach(() => {
  originalFetch = global.fetch;
  originalServiceToken = process.env.AI_TEACHER_SERVICE_TOKEN;
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalServiceToken === undefined) {
    delete process.env.AI_TEACHER_SERVICE_TOKEN;
  } else {
    process.env.AI_TEACHER_SERVICE_TOKEN = originalServiceToken;
  }
});

// This asserts on individual fields rather than deep-equalling the whole body,
// because the proxy now ALSO attaches the organisation's voice and the
// course's teaching profile. Pinning the exact body would mean this test had
// to be rewritten every time the teacher learns something new about its
// context, which is not what it is here to protect — it is here to protect
// the caller's own fields surviving the trip.
test("postChat forwards the caller's fields as JSON and passes through status + body", async () => {
  global.fetch = mock.fn(async (url, init) => {
    assert.equal(url, "http://localhost:8000/chat");
    assert.equal(init.method, "POST");
    assert.equal(init.headers["Content-Type"], "application/json");

    const sent = JSON.parse(init.body);
    assert.equal(sent.trigger, "question");
    assert.equal(sent.message, "hi");
    assert.deepEqual(sent.transcript, []);
    assert.deepEqual(sent.history, []);
    assert.equal(sent.language, "en");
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

// courseId is how the frontend tells the proxy which course this is. It is not
// part of the Python service's schema, and FastAPI would reject an unexpected
// field, so stripping it is load-bearing rather than tidiness.
test("postChat strips courseId before forwarding, since Python doesn't accept it", async () => {
  global.fetch = mock.fn(async (_url, init) => {
    const sent = JSON.parse(init.body);
    assert.equal("courseId" in sent, false);
    assert.equal(sent.trigger, "question");
    return { status: 200, json: async () => ({ reply: "ok" }) };
  });

  const req = {
    method: "POST",
    body: { trigger: "question", message: "hi", transcript: [], history: [], language: "en", courseId: 34 },
  };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 200);
});

test("postChat authenticates server-to-server calls when a token is configured", async () => {
  process.env.AI_TEACHER_SERVICE_TOKEN = "test-service-token";
  global.fetch = mock.fn(async (_url, init) => {
    assert.equal(init.headers.Authorization, "Bearer test-service-token");
    return { status: 200, json: async () => ({ reply: "ok" }) };
  });

  const req = {
    method: "POST",
    body: { trigger: "question", message: "hi", transcript: [], history: [], language: "en" },
  };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 200);
});

// The learner is mid-video with a question. A settings or course lookup that
// fails should cost them tailoring, never the answer itself.
test("postChat still answers when enrichment can't be attached", async () => {
  global.fetch = mock.fn(async (_url, init) => {
    const sent = JSON.parse(init.body);
    assert.equal(sent.message, "why?");
    return { status: 200, json: async () => ({ reply: "because" }) };
  });

  const req = {
    method: "POST",
    body: { trigger: "question", message: "why?", transcript: [], history: [], language: "en", courseId: 999999 },
  };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { reply: "because" });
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

test("postChat returns 502 ai_unavailable when the Python service is unreachable", async () => {
  global.fetch = mock.fn(async () => {
    throw new Error("connection refused");
  });

  const req = { method: "POST", body: {} };
  const res = makeRes();
  await aiTeacherController.postChat(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: "ai_unavailable" });
});

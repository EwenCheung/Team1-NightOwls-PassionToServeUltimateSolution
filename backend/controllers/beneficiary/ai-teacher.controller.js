const AI_TEACHER_SERVICE_URL = process.env.AI_TEACHER_SERVICE_URL || "http://localhost:8000";

async function forward(path, req, res) {
  const url = `${AI_TEACHER_SERVICE_URL}${path}`;
  const init =
    req.method === "GET"
      ? { method: "GET" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req.body),
        };

  let response;
  try {
    response = await fetch(url, init);
  } catch {
    res.status(502).json({ error: "ai_unavailable" });
    return;
  }
  const data = await response.json();
  res.status(response.status).json(data);
}

export const getCourses = (req, res) => forward("/courses", req, res);
export const getTranscript = (req, res) => forward("/transcript", req, res);
export const postChat = (req, res) => forward("/chat", req, res);

import "dotenv/config";
import express from "express";

import { router as beneficiaryRoute } from "./routes/beneficiary/beneficiary.route.js";
import { router as operatorRoute }    from "./routes/operator/operator.route.js";
import { router as volunteerRoute }   from "./routes/volunteer/volunteer.route.js";
import { router as formRoute }        from "./routes/forms.route.js";
import { router as authRoute }         from "./routes/auth.route.js";
import { router as publicBlogRoute }   from "./routes/public/public.route.js";
import { router as publicEventsRoute } from "./routes/public/events.route.js";

import { requireAuth } from "./helpers/requireAuth.js";
import session from "express-session";
import cors from "cors";
import pgSimple from "connect-pg-simple";
const PgSession = pgSimple(session);

const PORT = process.env.PORT || 3000;
const {
  BASE_URL,
  CORS_ORIGINS = "",
  SESSION_SECRET,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
} = process.env;

if (!BASE_URL || !SESSION_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "Missing required env vars: BASE_URL, SESSION_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY"
  );
  process.exit(1);
}

if (process.env.AUTH_DISABLED === "true" && process.env.NODE_ENV === "production") {
  throw new Error("AUTH_DISABLED=true cannot be used in production. Aborting.");
}

const app = express();
app.use(express.json());

// Public probe intentionally runs before session/database middleware.
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "backend" });
});


app.set('trust proxy', 1);

const configuredOrigin = new URL(BASE_URL);
const allowedOrigins = new Set([
  configuredOrigin.origin,
  ...CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => new URL(origin).origin),
]);

// Browsers treat localhost and 127.0.0.1 as different origins. Vite may use
// either one in local development (for example when it is started with an
// explicit --host), so accepting only BASE_URL makes a valid local login fail
// after Supabase authentication succeeds. Keep production exact, while making
// the two loopback spellings equivalent during development.
if (process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(configuredOrigin.hostname)) {
  const alternateHostname = configuredOrigin.hostname === "localhost" ? "127.0.0.1" : "localhost";
  const alternateOrigin = new URL(configuredOrigin.origin);
  alternateOrigin.hostname = alternateHostname;
  allowedOrigins.add(alternateOrigin.origin);
}


// cors must run before session: if session's DB-backed store throws (e.g. a
// pool timeout), express skips straight to the error handler, and any
// middleware after the one that threw never runs — including cors. Without
// this order, a plain 500 shows up in the browser as a misleading CORS
// failure instead of the real error.
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header are same-origin/non-browser clients.
      callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Content-Disposition"],
  })
);

app.use(
  session({
    store: new PgSession({
      conString: process.env.DATABASE_URL,
      tableName: "session",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production" ? true : "auto",
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
    },
  })
);

app.use((req, res, next) => {
  res.header("Vary", "Origin");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use("/auth",       authRoute);

// Unauthenticated. Serves only published blog posts, to readers with no
// account at all — the whole point of the public recap page is that someone
// who has never heard of us can read it and decide to come along.
// Deliberately mounted before every requireAuth tree so no session is
// consulted; see routes/public/public.route.js for what it exposes.
app.use("/public/events", publicEventsRoute);
app.use("/public",     publicBlogRoute);
app.use("/forms",      requireAuth(),            formRoute);
app.use("/beneficiary", requireAuth("beneficiary"), beneficiaryRoute);
app.use("/operator",   requireAuth("operator"),  operatorRoute);
app.use("/volunteer",  requireAuth("volunteer"), volunteerRoute);

// Test Route
app.get("/api/me", (req, res) => {
  return req.session?.user
    ? res.json(req.session.user)
    : res.status(401).json({ error: "Unauthorised" });
});

app.get("/", async (_, res) => {
  res.json({ msg: "hai" });
});

// Vercel invokes the exported Express app as a function. Local development
// still starts a normal HTTP listener through `npm start` / `npm run dev`.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Listening on http://localhost:${PORT}`);
  });
}

export default app;

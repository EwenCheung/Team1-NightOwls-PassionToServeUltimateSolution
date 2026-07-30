import "dotenv/config";
import express from "express";
import { neon } from "@neondatabase/serverless";

import { router as beneficiaryRoute } from "./routes/beneficiary/beneficiary.route.js";
import { router as operatorRoute } from "./routes/operator/operator.route.js";
import { router as formRoute } from "./routes/forms.route.js";
import { router as authRoute } from "./routes/auth.route.js";

import { connectMongo } from "./helpers/mongoose.js";
import { requireAuth } from "./helpers/requireAuth.js";
import session from "express-session";
import cors from "cors";
import pgSimple from "connect-pg-simple";
const PgSession = pgSimple(session);

const PORT = process.env.PORT || 3000;
const {
  MICROSOFT_TENANT_ID = "common",
  MICROSOFT_CLIENT_ID,
  MICROSOFT_CLIENT_SECRET,
  BASE_URL,
  REDIRECT_URI,
  SESSION_SECRET,
} = process.env;

if (
  !MICROSOFT_CLIENT_ID ||
  !MICROSOFT_CLIENT_SECRET ||
  !BASE_URL ||
  !REDIRECT_URI ||
  !SESSION_SECRET
) {
  console.error("Missing required env vars. Check .env");
  process.exit(1);
}

const app = express();
app.use(express.json());


app.set('trust proxy', 1);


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
      sameSite: "lax",
      secure: 'auto',
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
    },
  })
);

app.use(
  cors({
    origin: BASE_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use((req, res, next) => {
  res.header("Vary", "Origin");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
await connectMongo();

app.use("/auth", authRoute);
app.use("/forms", requireAuth(), formRoute);
app.use("/beneficiary", requireAuth("beneficiary"), beneficiaryRoute);
app.use("/operator", requireAuth("operator"), operatorRoute);

// Test Route
app.get("/api/me", (req, res) => {
  return req.session?.user
    ? res.json(req.session.user)
    : res.status(401).json({ error: "Unauthorised" });
});

app.get("/", async (_, res) => {
  res.json({ msg: "hai" });
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});

import crypto from "node:crypto";
import { v4 as uuid } from "uuid";
import "dotenv/config";
const sql = neon(process.env.DATABASE_URL);
import { neon } from "@neondatabase/serverless";

const {
  MICROSOFT_TENANT_ID = "common",
  MICROSOFT_CLIENT_ID,
  MICROSOFT_CLIENT_SECRET,
  REDIRECT_URI,
} = process.env;

export const b64url = (buf) =>
  buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

export function buildAuthUrl(req) {
  // CSRF + replay protection
  const state = uuid();
  const nonce = b64url(crypto.randomBytes(16));

  // Store in session to validate later
  req.session.oauth_state = state;
  req.session.oauth_nonce = nonce;

  const params = new URLSearchParams({
    client_id: MICROSOFT_CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    response_mode: "query",
    scope: "openid profile email offline_access User.Read",
    state,
    nonce,
  });

  return `https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}/oauth2/v2.0/authorize?${params.toString()}`;
}

export async function exchangeCodeForTokens(code) {
  const params = new URLSearchParams({
    client_id: MICROSOFT_CLIENT_ID,
    client_secret: MICROSOFT_CLIENT_SECRET,
    grant_type: "authorization_code",
    code,
    redirect_uri: REDIRECT_URI,
  });

  const resp = await fetch(
    `https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    }
  );

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Token exchange failed: ${resp.status} ${err}`);
  }
  return resp.json();
}

export async function fetchGraphMe(accessToken) {
  const resp = await fetch("https://graph.microsoft.com/v1.0/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!resp.ok) throw new Error(`Graph /me failed: ${resp.status}`);
  return resp.json();
}

export async function upsertOperatorFromMicrosoft({ email, name }) {
  const cbd = "";
  const rows = await sql/*sql*/ `
    INSERT INTO operators (name, email, cbd, created_at, updated_at)
    VALUES (${name}, ${email}, ${cbd},NOW(), NOW())
    ON CONFLICT (email) DO UPDATE
      SET name = EXCLUDED.name,
          updated_at = NOW()
    RETURNING operator_id, name, email, picture, created_at, updated_at, (xmax = 0) AS is_new;
  `;
  return rows[0];
}

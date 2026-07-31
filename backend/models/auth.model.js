import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import WebSocket from 'ws';

const sql = postgres(process.env.DATABASE_URL);

// See helpers/uploadFile.js for why the `ws` transport is needed on Node <22.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { realtime: { transport: WebSocket } }
);

export async function verifySupabaseToken(token) {
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    throw new Error(error?.message || 'Invalid or expired token');
  }
  return data.user; // { id, email, phone, user_metadata, ... }
}

export async function upsertOrGetOperator({ email, name }) {
  const rows = await sql`
    INSERT INTO operators (email, name, created_at, updated_at)
    VALUES (${email}, ${name}, NOW(), NOW())
    ON CONFLICT (email) DO UPDATE
      SET name       = COALESCE(EXCLUDED.name, operators.name),
          updated_at = NOW()
    RETURNING operator_id, email, name, picture, created_at, updated_at,
              (xmax = 0) AS is_new;
  `;
  return rows[0];
}

export async function upsertOrGetVolunteer({ email, name }) {
  const rows = await sql`
    INSERT INTO volunteers (email, name, created_at, updated_at)
    VALUES (${email}, ${name}, NOW(), NOW())
    ON CONFLICT (email) DO UPDATE
      SET name       = COALESCE(EXCLUDED.name, volunteers.name),
          updated_at = NOW()
    RETURNING volunteer_id, phone, name, email, skills, languages, availability,
              picture, created_at, updated_at, (xmax = 0) AS is_new;
  `;
  return rows[0];
}

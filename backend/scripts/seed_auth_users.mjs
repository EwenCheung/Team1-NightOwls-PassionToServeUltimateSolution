// ============================================================
// Seed the 25 Supabase Auth accounts used by the demo dataset.
//
//   node scripts/seed_auth_users.mjs        (run from backend/)
//
// Companion to seed_demo_full.sql, which creates the matching rows in
// operators / volunteers / beneficiaries. The two are linked by EMAIL, not by
// user_id — see backend/controllers/auth.controller.js, which upserts into the
// table for whichever role the user picked on the login screen. So the email
// strings here must match the SQL seed exactly.
//
// Uses auth.admin.createUser rather than an INSERT into auth.users, because the
// admin API also writes the auth.identities row that email+password sign-in
// needs. A raw INSERT produces an account that exists but cannot log in.
//
// Idempotent: accounts that already exist are left alone.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const envPath = join(dirname(fileURLToPath(import.meta.url)), "..", ".env");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const PASSWORD = "Abcd@1234";

const PEOPLE = [
  // ── Operators (NGO staff) ────────────────────────────────────────────────
  ["vivian_operator1@gmail.com", "Vivian Ng"],
  ["alvin_operator1@gmail.com", "Alvin Rajan"],
  ["mei_operator1@gmail.com", "Mei Ling Chua"],

  // ── Volunteers ───────────────────────────────────────────────────────────
  ["volunteer1@gmail.com", "Alice Tan"],
  ["volunteer2@gmail.com", "Ben Kumar"],
  ["volunteer3@gmail.com", "Chandra Rao"],
  ["volunteer4@gmail.com", "Divya Menon"],
  ["volunteer5@gmail.com", "Ethan Lim"],
  ["volunteer6@gmail.com", "Farah Ismail"],
  ["volunteer7@gmail.com", "Gerald Ong"],
  ["volunteer8@gmail.com", "Hui Shan Goh"],
  ["volunteer9@gmail.com", "Irfan Rahman"],
  ["volunteer10@gmail.com", "Jocelyn Wee"],

  // ── Beneficiaries / community members ────────────────────────────────────
  ["participant1@gmail.com", "Aminul Islam"],
  ["participant2@gmail.com", "Rahim Sheikh"],
  ["participant3@gmail.com", "Kumar Selvam"],
  ["participant4@gmail.com", "Maung Win"],
  ["participant5@gmail.com", "Nurul Aisyah"],
  ["participant6@gmail.com", "Hasan Ali"],
  ["participant7@gmail.com", "Sunil Thapa"],
  ["participant8@gmail.com", "Miguel Santos"],
  ["participant9@gmail.com", "Zaw Htet"],
  ["participant10@gmail.com", "Ravi Chandran"],
  ["participant11@gmail.com", "Siti Mariam"],
  ["participant12@gmail.com", "Arjun Pillai"],
];

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// listUsers is paginated; one pass is enough for a project this size but the
// loop keeps it correct if the account list grows past a page.
const existing = new Set();
for (let page = 1; ; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  data.users.forEach((u) => existing.add(u.email?.toLowerCase()));
  if (data.users.length < 1000) break;
}

let created = 0;
let skipped = 0;
for (const [email, full_name] of PEOPLE) {
  if (existing.has(email.toLowerCase())) {
    console.log(`skip    ${email} (already exists)`);
    skipped++;
    continue;
  }
  const { error } = await supabase.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error) {
    console.error(`FAILED  ${email}: ${error.message}`);
    process.exitCode = 1;
    continue;
  }
  console.log(`created ${email}  (${full_name})`);
  created++;
}

console.log(`\n${created} created, ${skipped} skipped, ${PEOPLE.length} total.`);

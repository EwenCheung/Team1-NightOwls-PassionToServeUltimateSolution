import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);

export async function upsertOrGetBeneficiary({ email, name }) {
  const rows = await sql`
    INSERT INTO beneficiaries (email, name, created_at, updated_at)
    VALUES (${email}, ${name}, NOW(), NOW())
    ON CONFLICT (email) DO UPDATE
      SET name       = COALESCE(EXCLUDED.name, beneficiaries.name),
          updated_at = NOW()
    RETURNING
      beneficiary_id, name, phone, email, picture, telegram,
      created_at, updated_at,
      (xmax = 0) AS is_new;
  `;
  return rows[0];
}

export async function getBeneficiaryById(id) {
  const [row] = await sql`
    SELECT beneficiary_id, name, phone, email, picture, telegram,
           interests, activity_tags, learning_goal, starting_knowledge,
           profile_completed, created_at, updated_at
    FROM   beneficiaries
    WHERE  beneficiary_id = ${id}
    LIMIT  1
  `;
  return row || null;
}

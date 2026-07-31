import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);

export async function upsertOrGetBeneficiary({ phone }) {
  const rows = await sql`
    INSERT INTO beneficiaries (phone, created_at, updated_at)
    VALUES (${phone}, NOW(), NOW())
    ON CONFLICT (phone) DO UPDATE
      SET updated_at = NOW()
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
           created_at, updated_at
    FROM   beneficiaries
    WHERE  beneficiary_id = ${id}
    LIMIT  1
  `;
  return row || null;
}

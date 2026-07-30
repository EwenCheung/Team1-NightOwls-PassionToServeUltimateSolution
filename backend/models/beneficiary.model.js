import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);

export async function upsertBeneficiaryFromMicrosoft({
  email,
  name,
  picture,
  telegram,
}) {
  const rows = await sql/*sql*/ `
    INSERT INTO beneficiaries
      (name, email, picture, telegram, created_at, updated_at)
    VALUES
      (${name}, ${email}, ${picture}, ${telegram}, NOW(), NOW())
    ON CONFLICT (email) DO UPDATE
      SET name               = EXCLUDED.name,
          picture            = COALESCE(EXCLUDED.picture, beneficiaries.picture),
          telegram           = COALESCE(EXCLUDED.telegram, beneficiaries.telegram),
          updated_at         = NOW()
    RETURNING
      beneficiary_id, name, email, picture, telegram,
      created_at, updated_at,
      (xmax = 0) AS is_new;
  `;
  return rows[0];
}

export async function getBeneficiaryById(id) {
  const [row] = await sql/*sql*/ `
      SELECT beneficiary_id, name, email, picture, telegram, created_at, updated_at
      FROM beneficiaries
      WHERE beneficiary_id = ${id}
      LIMIT 1
    `;
  return row || null;
}

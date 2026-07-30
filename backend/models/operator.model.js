import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);

export async function getOperatorById(id) {
  const [row] = await sql/*sql*/ `
      SELECT *
      FROM operators
      WHERE operator_id = ${id}
      LIMIT 1
    `;
  return row || null;
}

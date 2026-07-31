import { sql } from '../helpers/db.js';

export async function getOperatorById(id) {
  const [row] = await sql/*sql*/ `
      SELECT *
      FROM operators
      WHERE operator_id = ${id}
      LIMIT 1
    `;
  return row || null;
}

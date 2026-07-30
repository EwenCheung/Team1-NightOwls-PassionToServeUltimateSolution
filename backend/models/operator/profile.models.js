import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
import { HttpError } from "../../helpers/HttpError.js";

import { uploadAndGetUrl } from "../../helpers/uploadFile.js";

export const getProfile = async (operatorID) => {
  const response = await sql`
    SELECT
      c.*,
      COALESCE((
        SELECT COUNT(*)::int FROM events e
        WHERE e.operator_id = c.operator_id
      ), 0) AS event_count,
      COALESCE((
        SELECT COUNT(*)::int FROM announcements a
        WHERE a.operator_id = c.operator_id
      ), 0) AS announcement_count,
      COALESCE((
        SELECT COUNT(*)::int FROM follows f
        WHERE f.operator_id = c.operator_id
      ), 0) AS follower_count
    FROM operators c
    WHERE c.operator_id = ${operatorID};
  `;
  return response;
};

export const updateProfilePg = async (operator_id, file, cbd) => {
  const setClauses = [];
  const params = [];
  let i = 1;

  if (file) {
    const url = await uploadAndGetUrl(file);

    setClauses.push(`picture = '${url}'`);
  }
  if (cbd) {
    setClauses.push(`cbd = '${cbd}'`);
  }

  if (setClauses.length === 0) throw new HttpError(400, "No fields to update");

  setClauses.push("updated_at = NOW()");
  params.push(operator_id);

  const sqlText = `
    UPDATE operators
    SET ${setClauses.join(", ")}
    WHERE operator_id = $${i}
    RETURNING *;
  `;

  const result = await sql.query(sqlText, params);
  const row = result?.rows
    ? result.rows[0]
    : Array.isArray(result)
    ? result[0]
    : null;
  return row;
};

export const getAllOperators = async () => {
  const response = await sql`
    SELECT * FROM operators;
  `;

  const total = response.length;
  return {
    data: response,
    total,
  };
};

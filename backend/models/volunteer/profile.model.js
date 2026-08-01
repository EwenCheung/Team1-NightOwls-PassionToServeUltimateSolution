import { sql } from '../../helpers/db.js';
import { uploadAndGetUrl } from "../../helpers/uploadFile.js";

export const getProfile = async (volunteer_id) => {
  const response = await sql`
    SELECT
      v.*,
      COALESCE((
        SELECT COUNT(*)::int FROM volunteer_assignments va
        WHERE va.volunteer_id = v.volunteer_id AND va.status = 'completed'
      ), 0) AS completed_shifts,
      COALESCE((
        SELECT COUNT(*)::int FROM certificates c
        WHERE c.volunteer_id = v.volunteer_id
      ), 0) AS certificate_count
    FROM volunteers v
    WHERE v.volunteer_id = ${volunteer_id};
  `;
  return response;
};

export const updateProfile = async (volunteer_id, file, profileData = {}) => {
  const allowedFields = ["name", "email", "skills", "languages", "availability", "background"];
  const setClauses = [];
  const params = [];

  if (file) {
    const url = await uploadAndGetUrl(file);
    setClauses.push(`picture = '${url}'`);
  }

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(profileData, field) &&
        profileData[field] !== undefined) {
      setClauses.push(`"${field}" = $${params.length + 1}`);
      params.push(
        // skills/languages arrive as a JSON-encoded array string (FormData
        // field, not real JSON body) — parse back to a real array so the
        // driver serializes it as a Postgres TEXT[] literal, not JSON.
        field === "skills" || field === "languages"
          ? JSON.parse(profileData[field])
          : profileData[field]
      );
    }
  }

  if (setClauses.length === 0) throw new Error("No valid fields to update");

  setClauses.push("updated_at = NOW()");
  params.push(volunteer_id);

  const sqlText = `
    UPDATE volunteers
    SET ${setClauses.join(", ")}
    WHERE volunteer_id = $${params.length}
    RETURNING *;
  `;

  const result = await sql.unsafe(sqlText, params);
  return result?.rows ? result.rows[0] : Array.isArray(result) ? result[0] : null;
};

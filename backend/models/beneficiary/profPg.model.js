import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
import { uploadAndGetUrl } from "../../helpers/uploadFile.js";

export const getProfilePg = async (beneficiary_id) => {
  const response =
    await sql`SELECT * FROM beneficiaries WHERE beneficiary_id = ${beneficiary_id};`;
  return response;
};

export const getRegistrationsByBeneficiary = async (beneficiaryID) => {
  const response = await sql`
        SELECT
          r.beneficiary_id as beneficiary_id,
          r.event_id as event_id,
          r.registered_at as registered_at,
          r.present as present,
          r.attendance_updated as attendance_updated,
          s.name as beneficiary_name,
          s.email as beneficiary_email,
          s.telegram as telegram,
          s.picture as picture,
          s.created_at as created_at,
          s.updated_at as updated_at,
          e.title as title,
          e.subheader as subheader,
          e.description as description,
          e.location as location,
          e.start_ts as start_ts,
          e.end_ts as end_ts,
          e.poster as poster,
          e.max_signups as max_signups,
          e.num_signups as num_signups,
          e.num_favourites as num_favourites,
          e.form_id as form_id,
          c.operator_id as operator_id,
          c.name as operator_name,
          c.email as operator_email,
          c.cbd as cbd,
          f.favourited_at AS favourited_at,
          fo.followed_at AS followed_at
        FROM registrations r
        JOIN beneficiaries s ON r.beneficiary_id = s.beneficiary_id
        JOIN events e ON e.event_id = r.event_id
        JOIN operators c ON e.operator_id = c.operator_id
            LEFT JOIN favourites f
      ON f.event_id = e.event_id AND f.beneficiary_id = r.beneficiary_id
          LEFT JOIN follows fo
      ON fo.beneficiary_id = r.beneficiary_id AND fo.operator_id = c.operator_id
        WHERE r.beneficiary_id = ${beneficiaryID}
        `;
  return response;
};

export const updateProfilePg = async (beneficiary_id, file, profileData = {}) => {
  const allowUpdateFields = [
    "telegram",
  ];

  const setClauses = [];
  const params = [];
  if (file) {
    const url = await uploadAndGetUrl(file);

    setClauses.push(`picture = '${url}'`);
  }
  for (const field of allowUpdateFields) {
    if (
      Object.prototype.hasOwnProperty.call(profileData, field) &&
      profileData[field] !== undefined
    ) {
      setClauses.push(`"${field}" = $${params.length + 1}`);
      params.push(profileData[field]);
    }
  }

  if (setClauses.length === 0) throw new Error("No valid fields to update");

  setClauses.push("updated_at = NOW()");
  params.push(beneficiary_id);

  const sqlText = `
    UPDATE beneficiaries
    SET ${setClauses.join(", ")}
    WHERE beneficiary_id = $${params.length}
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

export const getFavouritesByBeneficiary = async (beneficiaryID) => {
  const response = await sql`
        SELECT
          f.beneficiary_id as beneficiary_id,
          f.event_id as event_id,
          f.favourited_at as favourited_at,
          s.name as beneficiary_name,
          s.email as beneficiary_email,
          s.telegram as telegram,
          s.picture as picture,
          s.created_at as created_at,
          s.updated_at as updated_at,
          e.title as title,
          e.subheader as subheader,
          e.description as description,
          e.location as location,
          e.start_ts as start_ts,
          e.end_ts as end_ts,
          e.poster as poster,
          e.max_signups as max_signups,
          e.num_signups as num_signups,
          e.num_favourites as num_favourites,
          e.form_id as form_id,
          c.operator_id as operator_id,
          c.name as operator_name,
          c.email as operator_email,
          c.cbd as cbd,
          fo.followed_at AS followed_at
        FROM favourites f
        JOIN beneficiaries s ON s.beneficiary_id = f.beneficiary_id
        JOIN events e ON e.event_id = f.event_id
        JOIN operators c ON c.operator_id = e.operator_id
        LEFT JOIN follows fo ON fo.beneficiary_id = f.beneficiary_id AND fo.operator_id = c.operator_id
        WHERE f.beneficiary_id = ${beneficiaryID}
        `;
  return response;
};

export const getFollowsByBeneficiary = async (beneficiaryID) => {
  const response = await sql`
        SELECT * FROM follows f
        JOIN beneficiaries s ON s.beneficiary_id = f.beneficiary_id
        JOIN operators c ON c.operator_id = f.operator_id
        WHERE f.beneficiary_id = ${beneficiaryID}
        `;
  return response;
};

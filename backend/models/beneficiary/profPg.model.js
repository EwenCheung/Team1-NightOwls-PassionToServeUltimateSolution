import { sql } from '../../helpers/db.js';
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

const arrayFields = ["interests", "activity_tags"];
const jsonFields = ["starting_knowledge"];

const allowUpdateFields = [
  "telegram",
  "phone",
  "interests",
  "activity_tags",
  "learning_goal",
  "starting_knowledge",
];

// Required for profile_completed; picture/starting_knowledge stay optional.
// interests/activity_tags are checked together below (step 3 lets a
// beneficiary satisfy "pick at least one" with either field).
//
// learning_goal is NOT here, deliberately. The onboarding form has a Skip
// button on that step and stopped validating it (see the comment above
// submitDetails in components/Modal/Onboarding.vue), but this list still
// demanded it. The result was a trap: you could complete every step the UI
// asked for, your answers saved fine, and profile_completed still computed
// to false — so the router bounced you back to /home?isNew=True and the
// onboarding modal reopened on every single beneficiary page, forever, with
// no way out through the UI.
//
// The rule is: this list may only contain fields the form actually forces
// you to fill. Anything the UI lets you skip cannot gate completion.
const requiredForCompletion = ["phone"];

const isFilled = (value, field) =>
  arrayFields.includes(field) ? Array.isArray(value) && value.length > 0 : !!value;

const hasAnyInterest = (merged) =>
  isFilled(merged.interests, "interests") || isFilled(merged.activity_tags, "activity_tags");

export const updateProfilePg = async (beneficiary_id, file, profileData = {}) => {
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
      if (arrayFields.includes(field)) {
        params.push(sql.array(profileData[field]));
      } else if (jsonFields.includes(field)) {
        params.push(JSON.stringify(profileData[field]));
      } else {
        params.push(profileData[field]);
      }
    }
  }

  if (setClauses.length === 0) throw new Error("No valid fields to update");

  const [existing] = await sql`SELECT * FROM beneficiaries WHERE beneficiary_id = ${beneficiary_id};`;
  const merged = { ...existing, ...profileData };
  const profileComplete =
    requiredForCompletion.every((field) => isFilled(merged[field], field)) && hasAnyInterest(merged);

  setClauses.push(`profile_completed = $${params.length + 1}`);
  params.push(profileComplete);

  setClauses.push("updated_at = NOW()");
  params.push(beneficiary_id);

  const sqlText = `
    UPDATE beneficiaries
    SET ${setClauses.join(", ")}
    WHERE beneficiary_id = $${params.length}
    RETURNING *;
  `;

  const result = await sql.unsafe(sqlText, params);
  return result[0] ?? null;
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

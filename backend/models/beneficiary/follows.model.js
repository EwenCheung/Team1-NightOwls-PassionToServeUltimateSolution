import { neon } from "@neondatabase/serverless";
import { HttpError } from "../../helpers/HttpError.js";
import { checkOperatorExists } from "../../helpers/checkOperator.js";
const sql = neon(`${process.env.DATABASE_URL}`);

export const followOperator = async (beneficiaryID, operatorID) => {
  await checkOperatorExists(operatorID);

  const response = await sql`
        INSERT INTO follows (beneficiary_id, operator_id)
        VALUES (${beneficiaryID}, ${operatorID})
        ON CONFLICT (beneficiary_id, operator_id) DO NOTHING
        RETURNING *;
    `;
  if (!response || response.length === 0) {
    throw new HttpError(409, "Already following this operator");
  }
  return response;
};

export const unfollowOperator = async (beneficiaryID, operatorID) => {
  await checkOperatorExists(operatorID);

  const checkFollow = await sql`
        SELECT * FROM follows
        WHERE beneficiary_id = ${beneficiaryID} AND operator_id = ${operatorID};
    `;
  if (!checkFollow || checkFollow.length === 0) {
    throw new HttpError(400, "Beneficiary is not following this operator");
  }

  await sql`
        DELETE FROM follows
        WHERE beneficiary_id = ${beneficiaryID} AND operator_id = ${operatorID}
        RETURNING *;`;
  return { success: true };
};

export const bulkFollow = async (beneficiaryID, cbd) => {
  if (!cbd) return { success: true, inserted: 0 };
  const inserted = await sql`
    INSERT INTO follows (beneficiary_id, operator_id)
    SELECT ${beneficiaryID}, c.operator_id
    FROM operators c
    WHERE c.cbd = ${cbd}`;

  return {
    success: true,
    inserted: inserted.length,
  };
};

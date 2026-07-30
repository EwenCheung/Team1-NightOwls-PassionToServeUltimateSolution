import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
import { HttpError } from './HttpError.js';

export const checkOperatorExists = async (operatorID) => {
    const result = await sql`
        SELECT * FROM operators WHERE operator_id = ${operatorID}
    `;
    if (!result || result.length === 0) {
        throw new HttpError(404, "Operator does not exist");
    }
    return result[0];
};

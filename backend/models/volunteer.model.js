import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);

export async function getVolunteerById(id) {
  const [row] = await sql`
    SELECT volunteer_id, phone, name, email, skills, languages, availability,
           picture, created_at, updated_at
    FROM   volunteers
    WHERE  volunteer_id = ${id}
    LIMIT  1
  `;
  return row || null;
}

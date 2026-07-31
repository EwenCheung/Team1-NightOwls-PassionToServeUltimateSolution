import postgres from 'postgres';
import { HttpError } from "../helpers/HttpError.js";

const sql = postgres(process.env.DATABASE_URL);

async function fetchFormWithFields(id) {
  const [form] = await sql`SELECT * FROM forms WHERE id = ${id}`;
  if (!form) return null;
  const fields = await sql`
    SELECT id, form_id, name, label, required, max_len AS "maxLen", sort_order
    FROM form_fields
    WHERE form_id = ${id}
    ORDER BY sort_order
  `;
  return { ...form, fields };
}

export async function createForm({ title, fields = [], published = true }) {
  const names = fields.map((f) => f.name);
  if (new Set(names).size !== names.length)
    throw new HttpError(400, "Field names must be unique.");

  const [form] = await sql`
    INSERT INTO forms (title, published)
    VALUES (${title}, ${published})
    RETURNING *
  `;

  if (fields.length > 0) {
    await sql`
      INSERT INTO form_fields ${sql(
        fields.map((f, i) => ({
          form_id: form.id,
          name: f.name,
          label: f.label,
          required: f.required ?? false,
          max_len: f.maxLen ?? 500,
          sort_order: i,
        }))
      )}
    `;
  }

  return { ...form, fields };
}

export async function getFormById(id, { requirePublished = true } = {}) {
  const form = await fetchFormWithFields(id);
  if (!form) return null;
  if (requirePublished && !form.published) return null;
  return form;
}

export async function listPublishedForms() {
  return sql`SELECT id, title FROM forms WHERE published = true`;
}

export async function createSubmission(formId, answers = {}) {
  const form = await getFormById(formId, { requirePublished: true });
  if (!form) throw new HttpError(404, "Form not found");

  const allowed = new Map(form.fields.map((f) => [f.name, f]));
  for (const key of Object.keys(answers)) {
    if (!allowed.has(key)) throw new HttpError(400, `Unknown field: ${key}`);
    if (typeof answers[key] !== "string")
      throw new HttpError(400, `Field ${key} must be text.`);
  }
  for (const f of form.fields) {
    const v = answers[f.name];
    if (f.required && (!v || v.trim() === ""))
      throw new HttpError(400, `Missing required field: ${f.name}`);
    if (v && v.length > (f.maxLen ?? 500))
      throw new HttpError(400, `Field ${f.name} exceeds maxLen.`);
  }

  const [sub] = await sql`
    INSERT INTO form_submissions (form_id, answers)
    VALUES (${formId}, ${sql.json(answers)})
    RETURNING *
  `;
  return { submissionId: sub.id };
}

export async function getSubmissionsByForm(formId, { limit = 100, skip = 0 } = {}) {
  return sql`
    SELECT * FROM form_submissions
    WHERE form_id = ${formId}
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${skip}
  `;
}

export async function getSubmissionById(submissionId) {
  const [sub] = await sql`SELECT * FROM form_submissions WHERE id = ${submissionId}`;
  if (!sub) throw new HttpError(404, "Submission not found");
  return sub;
}

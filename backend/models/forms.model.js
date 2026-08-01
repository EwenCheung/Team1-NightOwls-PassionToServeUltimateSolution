import { sql } from '../helpers/db.js';
import { HttpError } from "../helpers/HttpError.js";

export const VALID_TYPES = ['text', 'single_select', 'dropdown', 'multi_select'];
export const SELECT_TYPES = ['single_select', 'dropdown', 'multi_select'];

async function fetchFormWithFields(id) {
  const [form] = await sql`SELECT * FROM forms WHERE id = ${id}`;
  if (!form) return null;
  const fields = await sql`
    SELECT id, form_id, name, label, required, max_len AS "maxLen", sort_order, type, options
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

  for (const f of fields) {
    const type = f.type ?? 'text';
    if (!VALID_TYPES.includes(type))
      throw new HttpError(400, `Field ${f.name}: invalid type "${type}".`);
    if (SELECT_TYPES.includes(type)) {
      const options = (f.options ?? []).filter((o) => typeof o === 'string' && o.trim());
      if (options.length < 2)
        throw new HttpError(400, `Field ${f.name}: ${type} needs at least 2 options.`);
    }
  }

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
          type: f.type ?? 'text',
          options: SELECT_TYPES.includes(f.type)
            ? f.options.filter((o) => typeof o === 'string' && o.trim())
            : null,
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
    const field = allowed.get(key);
    if (!field) throw new HttpError(400, `Unknown field: ${key}`);

    const v = answers[key];
    if (field.type === 'multi_select') {
      if (!Array.isArray(v) || v.some((o) => typeof o !== 'string'))
        throw new HttpError(400, `Field ${key} must be a list of options.`);
      if (v.some((o) => !field.options?.includes(o)))
        throw new HttpError(400, `Field ${key} contains an option that isn't offered.`);
    } else if (field.type === 'single_select' || field.type === 'dropdown') {
      if (typeof v !== "string") throw new HttpError(400, `Field ${key} must be text.`);
      if (v && !field.options?.includes(v))
        throw new HttpError(400, `Field ${key} isn't one of the offered options.`);
    } else {
      if (typeof v !== "string") throw new HttpError(400, `Field ${key} must be text.`);
    }
  }
  for (const f of form.fields) {
    const v = answers[f.name];
    const isEmpty = f.type === 'multi_select' ? !v || v.length === 0 : !v || v.trim() === "";
    if (f.required && isEmpty)
      throw new HttpError(400, `Missing required field: ${f.name}`);
    if (f.type === 'text' && v && v.length > (f.maxLen ?? 500))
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

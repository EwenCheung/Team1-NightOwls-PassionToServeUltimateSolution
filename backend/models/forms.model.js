import { HttpError } from "../helpers/HttpError.js";
import mongoose from "mongoose";

const FieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // HAS TO BE UNIQUEEEEE
    label: { type: String, required: true },
    required: { type: Boolean, default: false },
    maxLen: { type: Number, default: 500 },
  },
  { _id: false }
);

const FormSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    published: { type: Boolean, default: true },
    fields: { type: [FieldSchema], default: [] },
  },
  { timestamps: true }
);

FormSchema.index({ published: 1 });

const SubmissionSchema = new mongoose.Schema(
  {
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    createdAt: { type: Date, default: Date.now, index: true },
    answers: { type: Object, required: true }, // array of  [fieldName]: "text" data !!
  },
  { versionKey: false }
);

SubmissionSchema.index({ formId: 1, createdAt: -1 });

export const Form = mongoose.models.Form || mongoose.model("Form", FormSchema);
export const Submission =
  mongoose.models.Submission || mongoose.model("Submission", SubmissionSchema);

export async function createForm({ title, fields = [], published = true }) {
  const names = fields.map((f) => f.name);
  if (new Set(names).size !== names.length)
    throw new HttpError(400, "Field names must be unique.");
  return Form.create({ title, fields, published });
}

export async function getFormById(id, { requirePublished = true } = {}) {
  const form = await Form.findById(id).lean();
  if (!form) return null;
  if (requirePublished && !form.published) return null;
  return form;
}

export async function listPublishedForms() {
  return Form.find({ published: true }).select("title").lean();
}

export async function createSubmission(formId, answers = {}) {
  const form = await getFormById(formId, { requirePublished: true });
  if (!form) throw new HttpError(404, "Form not found");

  const allowed = new Map(form.fields.map((f) => [f.name, f]));
  for (const key of Object.keys(answers)) {
    if (!allowed.has(key)) throw new HttpError(400, `Unknown field: ${key}`);
    if (typeof answers[key] !== "string")
      // only allow text input fields due to time
      throw new HttpError(400, `Field ${key} must be text.`);
  }
  for (const f of form.fields) {
    const v = answers[f.name];
    if (f.required && (!v || v.trim() === ""))
      throw new HttpError(400, `Missing required field: ${f.name}`);
    if (v && v.length > (f.maxLen ?? 500))
      throw new HttpError(400, `Field ${f.name} exceeds maxLen.`);
  }

  const sub = await Submission.create({ formId: form._id, answers });
  return { submissionId: sub._id };
}

export async function getSubmissionsByForm(
  formId,
  { limit = 100, skip = 0 } = {}
) {
  return Submission.find({ formId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
}

export async function getSubmissionById(submissionId) {
  // ensure only valid ObjectId
  if (!mongoose.Types.ObjectId.isValid(submissionId)) {
    throw new HttpError(400, "Invalid!");
  }

  return Submission.findById(submissionId).lean();
}

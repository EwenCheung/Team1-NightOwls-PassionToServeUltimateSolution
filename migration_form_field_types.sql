-- Adds question types (single/dropdown/multi-select) to sign-up form fields,
-- alongside the existing free-text type. Additive and backward compatible:
-- existing rows default to 'text', matching current behavior exactly.
-- See docs/feature/form-question-types/SPEC.md
ALTER TABLE public.form_fields
  ADD COLUMN IF NOT EXISTS type    TEXT NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS options TEXT[];

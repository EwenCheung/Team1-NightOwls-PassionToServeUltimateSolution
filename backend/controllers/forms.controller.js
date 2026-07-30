import * as formsModel from "../models/forms.model.js";
import { updateEvent } from "../models/operator/events.model.js";

export async function postCreateForm(req, res) {
  try {
    const event_id = req.query.event_id;
    const form = await formsModel.createForm(req.body);
    const form_id = form._id;
    const operatorID = req.session?.user?.operator_id;
    await updateEvent(operatorID, event_id, { form_id: form_id });
    res.json(form);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

export async function getForm(req, res) {
  try {
    const form = await formsModel.getFormById(req.params.id, {
      requirePublished: true,
    });
    if (!form) return res.status(404).json({ error: "Form not found" });
    res.json(form);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

export async function getForms(_req, res) {
  try {
    const forms = await formsModel.listPublishedForms();
    res.json(forms);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

export async function postSubmission(req, res) {
  try {
    const result = await formsModel.createSubmission(
      req.params.id,
      req.body?.answers || {}
    );
    res.status(201).json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

export async function getFormSubmissions(req, res) {
  try {
    const { limit, skip } = req.query;
    const subs = await formsModel.getSubmissionsByForm(req.params.id, {
      limit: Math.min(Number(limit) || 100, 1000),
      skip: Number(skip) || 0,
    });
    res.json(subs);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

export async function getSubmissionById(req, res) {
  try {
    const submissionId = req.params.submissionId;
    const result = await formsModel.getSubmissionById(submissionId);

    return res.json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
}

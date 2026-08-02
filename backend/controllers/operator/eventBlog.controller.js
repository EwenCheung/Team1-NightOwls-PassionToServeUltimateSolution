import * as blogModel from "../../models/operator/eventBlog.model.js";

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getPhotos = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const photos = await blogModel.getPhotosForOperator(operatorID, req.params.eventId);
  return res.status(200).json({ photos });
});

export const getBlog = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const blog = await blogModel.getBlogByEvent(operatorID, req.params.eventId);
  // 200 with null rather than 404: "this event has no recap yet" is a normal
  // state the UI renders, not an error worth a red toast.
  return res.status(200).json({ blog });
});

export const generate = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const photoIds = Array.isArray(req.body?.photoIds) ? req.body.photoIds : null;
  const instructions = typeof req.body?.instructions === "string"
    ? req.body.instructions.trim().slice(0, 1000)
    : "";
  const currentDraft = req.body?.currentDraft && typeof req.body.currentDraft === "object"
    ? req.body.currentDraft
    : null;
  const blog = await blogModel.generateBlog(operatorID, req.params.eventId, photoIds, {
    instructions,
    currentDraft,
  });
  return res.status(200).json({ blog });
});

export const update = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const { blogId, ...fields } = req.body ?? {};
  const blog = await blogModel.updateBlog(operatorID, req.params.blogId, fields);
  return res.status(200).json({ blog });
});

export const publish = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const blog = await blogModel.setPublished(operatorID, req.params.blogId, true);
  return res.status(200).json({ blog });
});

export const unpublish = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const blog = await blogModel.setPublished(operatorID, req.params.blogId, false);
  return res.status(200).json({ blog });
});

export const excludePhoto = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const excluded = req.body?.excluded === true;
  const photo = await blogModel.setPhotoExcluded(operatorID, req.params.photoId, excluded);
  return res.status(200).json({ photo });
});

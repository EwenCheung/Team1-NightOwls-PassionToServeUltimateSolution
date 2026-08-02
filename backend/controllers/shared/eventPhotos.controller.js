import * as photoModel from "../../models/shared/eventPhotoUpload.model.js";

// One controller serving both the beneficiary and volunteer route trees.
// The role comes from the session (set by requireAuth), never from the
// request body — a beneficiary must not be able to upload as a volunteer by
// changing a field.
const roleOf = (req) => req.session?.user?.type;
const idOf = (req) =>
  req.session?.user?.type === "volunteer"
    ? req.session?.user?.volunteer_id
    : req.session?.user?.beneficiary_id;

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const upload = handle(async (req, res) => {
  // multipart/form-data, so booleans arrive as strings.
  const attested = req.body?.attested === true || req.body?.attested === "true";

  const photo = await photoModel.uploadEventPhoto({
    role: roleOf(req),
    userID: idOf(req),
    eventID: req.params.eventId,
    file: req.file,
    caption: req.body?.caption,
    attested,
  });
  return res.status(201).json({ photo });
});

export const myPhotos = handle(async (req, res) => {
  const photos = await photoModel.getMyEventPhotos(
    roleOf(req),
    idOf(req),
    req.params.eventId
  );
  return res.status(200).json({ photos });
});

export const remove = handle(async (req, res) => {
  const photo = await photoModel.deleteMyPhoto(roleOf(req), idOf(req), req.params.photoId);
  return res.status(200).json({ photo });
});

export const setConsent = handle(async (req, res) => {
  const result = await photoModel.setPhotoConsent(
    roleOf(req),
    idOf(req),
    req.params.eventId,
    req.body?.consent === true
  );
  return res.status(200).json(result);
});

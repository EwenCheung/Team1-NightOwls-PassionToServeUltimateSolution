import { Router } from "express";
// photoUpload, not the shared `upload`: that one only accepts .ics and .png,
// and photos off a phone are almost always JPEG.
import { hasAllowedPhotoSignature, photoUpload } from "../../helpers/upload.js";
import * as photosController from "../../controllers/shared/eventPhotos.controller.js";

// Mounted into BOTH the beneficiary and volunteer trees. Each is already
// behind its own requireAuth(role), so the controller can trust
// req.session.user.type to decide which attendance table to check.
export const router = Router();

// multer rejects (wrong format, file too big) throw inside middleware, which
// would otherwise reach the generic error handler as an opaque 500. The
// person uploading needs to know it was their file and what to do about it,
// so the rejection is caught here and returned as a 400 with multer's own
// message.
const acceptPhoto = (req, res, next) =>
  photoUpload.single("file")(req, res, (err) => {
    if (!err) {
      if (!req.file || hasAllowedPhotoSignature(req.file.buffer)) return next();
      return res.status(400).json({
        error: "That file is not a valid JPG, PNG, WEBP or GIF image.",
      });
    }
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    return res.status(400).json({
      error: tooBig
        ? "That photo is larger than 1 MB after compression. Please pick a smaller one."
        : err.message || "That file couldn't be uploaded.",
    });
  });

router.post("/:eventId/photos", acceptPhoto, photosController.upload);
router.get("/:eventId/photos", photosController.myPhotos);
router.patch("/:eventId/photo-consent", photosController.setConsent);
router.delete("/photos/:photoId", photosController.remove);

import multer from "multer";

const ICS_MIME_STRICT = new Set([
  "text/calendar",
  "text/x-vcalendar",
  "application/ics",
]);

const PNG_MIME_STRICT = new Set(["image/png", "image/x-png"]);

const GENERIC_MIME = new Set([
  "application/octet-stream",
  "binary/octet-stream",
  "text/plain",
  "application/text",
]);

function icsOrPngOnly(_req, file, cb) {
  const mimetype = (file.mimetype || "").split(";")[0].toLowerCase();
  const name = (file.originalname || "").toLowerCase();
  const isIcs = name.endsWith(".ics");
  const isPng = name.endsWith(".png");

  if (ICS_MIME_STRICT.has(mimetype) || PNG_MIME_STRICT.has(mimetype)) {
    return cb(null, true);
  }

  if (GENERIC_MIME.has(mimetype) && (isIcs || isPng)) {
    return cb(null, true);
  }

  return cb(new Error("Please upload a .ics or .png file"));
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 }, // 20MB
  fileFilter: icsOrPngOnly,
});

// ── Event photos ─────────────────────────────────────────────────────────
//
// A separate instance rather than widening `upload`: that filter exists to
// keep calendar imports and posters narrow, and loosening it would quietly
// widen every existing endpoint too.
//
// The important difference is JPEG. Photos taken on a phone are almost
// always JPEG, so the .ics/.png filter above rejected every real upload
// this feature would ever receive.
const PHOTO_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/x-png",
  "image/webp",
  "image/gif",
]);

const PHOTO_EXT = /\.(jpe?g|png|webp|gif)$/i;

export function hasAllowedPhotoSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.subarray(0, 8).equals(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
  const header = buffer.subarray(0, 6).toString("ascii");
  const isGif = header === "GIF87a" || header === "GIF89a";
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return isJpeg || isPng || isGif || isWebp;
}

function photosOnly(_req, file, cb) {
  const mimetype = (file.mimetype || "").split(";")[0].toLowerCase();
  const name = (file.originalname || "").toLowerCase();

  if (PHOTO_MIME.has(mimetype)) return cb(null, true);

  // Some Android browsers send application/octet-stream for camera-roll
  // files, so fall back to the extension rather than rejecting a valid photo.
  if (GENERIC_MIME.has(mimetype) && PHOTO_EXT.test(name)) return cb(null, true);

  // HEIC gets its own message. iPhones shoot HEIC by default, and although
  // iOS usually converts on upload, when it doesn't the file is unreadable
  // in every browser — so "unsupported format" would be a confusing thing
  // to tell someone whose photo looks perfectly fine to them.
  if (/heic|heif/.test(mimetype) || /\.hei[cf]$/i.test(name)) {
    return cb(
      new Error(
        "This photo is in HEIC format, which browsers can't display. Please change your camera setting to 'Most Compatible', or share the photo to yourself first to convert it."
      )
    );
  }

  return cb(new Error("Please upload a photo (JPG, PNG, WEBP or GIF)."));
}

export const photoUpload = multer({
  storage: multer.memoryStorage(),
  // The browser compresses large photos first. Enforce the final 1MB ceiling
  // again here because API callers can bypass the UI.
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: photosOnly,
});

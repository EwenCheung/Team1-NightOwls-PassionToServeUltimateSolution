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

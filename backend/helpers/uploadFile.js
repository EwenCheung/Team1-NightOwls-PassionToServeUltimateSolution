import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

// Node <22 has no native WebSocket global, which @supabase/supabase-js's
// realtime client requires at construction time even though this app never
// uses realtime subscriptions (only Storage). Passing `ws` as the transport
// avoids forcing everyone on the team onto Node 22.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { realtime: { transport: WebSocket } }
);
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "uploads";
const EVENT_PHOTO_BUCKET =
  process.env.SUPABASE_EVENT_PHOTO_BUCKET || "event-photos";
const EVENT_PHOTO_PREFIX = "event-photo:";

const extensionFor = (originalname = "") => {
  const dot = originalname.lastIndexOf(".");
  return dot === -1 ? "" : originalname.slice(dot).toLowerCase();
};

export const buildEventPhotoPath = (eventID, originalname = "") =>
  `events/${Number(eventID)}/${Date.now()}-${crypto.randomBytes(8).toString("hex")}${extensionFor(originalname)}`;

export async function uploadAndGetUrl(file) {
  const { buffer, originalname, mimetype } = file;
  const ext = originalname?.includes(".")
    ? "." + originalname.split(".").pop()
    : "";
  const key = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(key, buffer, {
      contentType: mimetype,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(key);

  return publicUrl;
}

/**
 * Event photos contain identifiable people and must not live in the public
 * uploads bucket. Store a prefixed private-object reference in the existing
 * URL column; callers obtain short-lived signed URLs after applying the
 * relevant consent and authorization checks.
 */
export async function uploadEventPhoto(file, eventID) {
  const path = buildEventPhotoPath(eventID, file.originalname);
  const { error } = await supabase.storage
    .from(EVENT_PHOTO_BUCKET)
    .upload(path, file.buffer, {
      contentType: file.mimetype,
      cacheControl: "60",
      upsert: false,
    });

  if (error) {
    throw new Error(
      `Event photo upload failed: ${error.message}. Check that ${EVENT_PHOTO_BUCKET} exists and is private.`
    );
  }
  return `${EVENT_PHOTO_PREFIX}${path}`;
}

const eventPhotoPath = (reference) =>
  reference?.startsWith(EVENT_PHOTO_PREFIX)
    ? reference.slice(EVENT_PHOTO_PREFIX.length)
    : null;

export async function getEventPhotoUrl(reference, expiresIn = 300) {
  const path = eventPhotoPath(reference);
  if (!path) return reference ?? null;
  const { data, error } = await supabase.storage
    .from(EVENT_PHOTO_BUCKET)
    .createSignedUrl(path, expiresIn);
  if (error) throw new Error(`Could not create event photo URL: ${error.message}`);
  return data.signedUrl;
}

export async function removeEventPhoto(reference) {
  const path = eventPhotoPath(reference);
  if (!path) return;
  const { error } = await supabase.storage
    .from(EVENT_PHOTO_BUCKET)
    .remove([path]);
  if (error) throw new Error(`Could not remove event photo: ${error.message}`);
}

export async function resolveEventPhotoUrl(photo, expiresIn = 300) {
  return getEventPhotoUrl(photo?.url, expiresIn);
}

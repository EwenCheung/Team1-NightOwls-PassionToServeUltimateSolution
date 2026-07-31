import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "uploads";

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

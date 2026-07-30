import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

if (!process.env.AWS_REGION) {
  throw new Error("Missing required environment variable: AWS_REGION");
}
if (!process.env.S3_BUCKET) {
  throw new Error("Missing required environment variable: S3_BUCKET");
}
const s3 = new S3Client({ region: process.env.AWS_REGION });

export async function uploadAndGetUrl(file) {
  const { buffer, originalname, mimetype } = file;
  const ext =
    originalname && originalname.includes(".")
      ? "." + originalname.split(".").pop()
      : "";
  const key = `public/${Date.now()}-${crypto
    .randomBytes(8)
    .toString("hex")}${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const base = `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com`;
  const safeKey = key.split("/").map(encodeURIComponent).join("/");
  return `${base}/${safeKey}`; // perma URL
}

import { compressImage } from "./compressImage";

/**
 * Compress an image in the browser, upload it to Cloudinary (unsigned preset)
 * and return its public URL.
 */
export async function uploadImage(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error("Image uploads aren't configured. Please contact support.");
  }

  const compressed = await compressImage(file);
  const form = new FormData();
  form.append("file", compressed);
  form.append("upload_preset", uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.secure_url) {
    throw new Error("Upload failed. Please try again.");
  }
  return result.secure_url;
}

import "server-only";

import path from "node:path";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseProfileBucket, getSupabaseUploadsBucket, hasSupabaseEnv } from "@/lib/supabase/env";

function sanitizeFileName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function uploadFileToBucket(bucket: string, filePath: string, file: File) {
  const supabase = createSupabaseAdminClient();
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage.from(bucket).upload(filePath, buffer, {
    contentType: file.type || "application/octet-stream",
    upsert: true,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadProfilePhotoToStorage(tenantSlug: string, customerId: string, file: File) {
  if (!hasSupabaseEnv()) {
    throw new Error("Supabase storage is not configured.");
  }

  const extension = path.extname(file.name) || ".jpg";
  const safeBase = sanitizeFileName(path.basename(file.name, extension)) || "profile";
  const filePath = `${tenantSlug}/profiles/${customerId}-${safeBase}${extension.toLowerCase()}`;
  return uploadFileToBucket(getSupabaseProfileBucket(), filePath, file);
}

export async function uploadWasteAssetToStorage(
  tenantSlug: string,
  namespace: "bookings" | "documents",
  entityId: string,
  file: File,
) {
  if (!hasSupabaseEnv()) {
    throw new Error("Supabase storage is not configured.");
  }

  const extension = path.extname(file.name) || ".bin";
  const safeBase = sanitizeFileName(path.basename(file.name, extension)) || namespace;
  const filePath = `${tenantSlug}/${namespace}/${entityId}/${Date.now()}-${safeBase}${extension.toLowerCase()}`;
  return uploadFileToBucket(getSupabaseUploadsBucket(), filePath, file);
}

export async function deleteStoredFile(bucket: string, filePath: string) {
  if (!hasSupabaseEnv()) {
    return;
  }

  const supabase = createSupabaseAdminClient();
  await supabase.storage.from(bucket).remove([filePath]);
}

const requiredClientEnv = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const;

export function hasSupabaseEnv() {
  return requiredClientEnv.every((key) => Boolean(process.env[key]));
}

export function getSupabaseUrl() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!value) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }

  return value;
}

export function getSupabaseAnonKey() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!value) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured.");
  }

  return value;
}

export function getSupabaseServiceRoleKey() {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!value) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }

  return value;
}

export function getSupabaseProfileBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET_PROFILE_PHOTOS || "profile-photos";
}

export function getSupabaseUploadsBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET_WASTE_UPLOADS || "waste-uploads";
}

export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function allowJsonFallback() {
  if (process.env.ALLOW_JSON_FALLBACK) {
    return process.env.ALLOW_JSON_FALLBACK === "true";
  }

  return process.env.NODE_ENV !== "production";
}

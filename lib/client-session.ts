export const STRIDE_SESSION_KEY = "stride-session-role";
export const STRIDE_ONBOARDING_KEY = "stride-onboarding-complete";

export function readStoredRole() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STRIDE_SESSION_KEY);
}

export function writeStoredRole(role: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STRIDE_SESSION_KEY, role);
}

export function clearStoredRole() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STRIDE_SESSION_KEY);
}

export function readOnboardingComplete() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STRIDE_ONBOARDING_KEY) === "true";
}

export function writeOnboardingComplete(value = true) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STRIDE_ONBOARDING_KEY, value ? "true" : "false");
}

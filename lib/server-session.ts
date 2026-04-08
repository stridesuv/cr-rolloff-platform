import { cookies } from "next/headers";

export const STRIDE_SESSION_ROLE_COOKIE = "stride_session_role";
export const STRIDE_SESSION_EMAIL_COOKIE = "stride_session_email";
export const STRIDE_SESSION_USER_COOKIE = "stride_session_user";

export async function getServerSession() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(STRIDE_SESSION_USER_COOKIE)?.value ?? null;
  const role = cookieStore.get(STRIDE_SESSION_ROLE_COOKIE)?.value ?? null;
  const email = cookieStore.get(STRIDE_SESSION_EMAIL_COOKIE)?.value ?? null;

  return { userId, role, email };
}

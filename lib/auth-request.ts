import type {
  AppRole,
  AuthenticatedUserContext,
  AugmentedNextRequest,
} from "@/types/request";

const BACKEND_BASE_URL =
  process.env.BACKEND_INTERNAL_URL ||
  (process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "")
    : "http://127.0.0.1:5000");

export function getBackendBaseUrl(): string {
  return BACKEND_BASE_URL.replace(/\/+$/, "");
}

export function normalizeAppRole(rawRole?: string | null): AppRole {
  const lower = String(rawRole || "").trim().toLowerCase();
  if (
    lower.includes("admin") ||
    lower.includes("kasir") ||
    lower.includes("operator")
  ) {
    return "ADMIN";
  }
  return "USER";
}

/**
 * Mengambil sesi pengguna dari HttpOnly cookie `sca_session` melalui Backend `/api/auth/me`
 * dan melakukan augmentasi atribut `request.user` serta `request.role`.
 */
export async function augmentAuthenticatedRequest(
  request: AugmentedNextRequest
): Promise<AuthenticatedUserContext | null> {
  const sessionCookie = request.cookies.get("sca_session")?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Cookie: `sca_session=${sessionCookie}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const payload = await res.json();
    const userData = payload?.data;
    if (!userData?.id) {
      return null;
    }

    const normalizedRole = normalizeAppRole(userData.normalizedRole || userData.role);
    const context: AuthenticatedUserContext = {
      userId: String(userData.id),
      email: String(userData.email || ""),
      name: userData.name ? String(userData.name) : undefined,
      role: String(userData.role || normalizedRole),
      normalizedRole,
    };

    request.user = context;
    request.role = normalizedRole;
    return context;
  } catch {
    return null;
  }
}

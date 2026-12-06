import type { AuthenticatedUserContext } from "@/types/request";
import { getBackendBaseUrl } from "@/lib/auth-request";

export interface PublicServiceItem {
  id: string;
  name: string;
  category?: string;
  price: number;
  unit?: string;
  estimatedHours?: number;
}

export interface OperationalHourItem {
  day: string;
  open: string;
  close: string;
  isOpen?: boolean;
}

export interface AuthorizedOrderBundle {
  order: Record<string, any>;
  tracking: Record<string, any> | null;
  payment: Record<string, any> | null;
}

/**
 * Mengambil katalog layanan publik menggunakan Next.js Data Cache (revalidate: 60 detik).
 */
export async function getCachedPublicServices(): Promise<PublicServiceItem[]> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/services`, {
      method: "GET",
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

/**
 * Mengambil jam operasional outlet menggunakan Next.js Data Cache (revalidate: 300 detik).
 */
export async function getCachedOperationalHours(): Promise<OperationalHourItem[]> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/info/operational-hours`, {
      method: "GET",
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

/**
 * Data Access Layer (DAL) untuk detail pesanan dengan filter hak akses (`role` & `user_id`).
 */
export async function getAuthorizedOrderById(
  orderId: string,
  user: AuthenticatedUserContext,
  sessionCookieValue: string
): Promise<AuthorizedOrderBundle | null> {
  const safeId = encodeURIComponent(orderId);
  const headers = {
    Accept: "application/json",
    Cookie: `sca_session=${sessionCookieValue}`,
  };

  const orderRes = await fetch(`${getBackendBaseUrl()}/api/orders/${safeId}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!orderRes.ok) {
    return null;
  }

  const orderJson = await orderRes.json();
  const order = orderJson?.data;
  if (!order) {
    return null;
  }

  // Filter hak akses di DAL: non-ADMIN hanya boleh membaca order miliknya sendiri.
  if (
    user.normalizedRole !== "ADMIN" &&
    String(order.userId || order.user_id || "") !== user.userId
  ) {
    return null;
  }

  const [trackingRes, paymentRes] = await Promise.allSettled([
    fetch(`${getBackendBaseUrl()}/api/tracking/${safeId}`, {
      method: "GET",
      headers,
      cache: "no-store",
    }),
    fetch(`${getBackendBaseUrl()}/api/payments/status/${safeId}`, {
      method: "GET",
      headers,
      cache: "no-store",
    }),
  ]);

  let tracking: Record<string, any> | null = null;
  if (trackingRes.status === "fulfilled" && trackingRes.value.ok) {
    const tj = await trackingRes.value.json().catch(() => null);
    tracking = tj?.data ?? null;
  }

  let payment: Record<string, any> | null = null;
  if (paymentRes.status === "fulfilled" && paymentRes.value.ok) {
    const pj = await paymentRes.value.json().catch(() => null);
    payment = pj?.data ?? null;
  }

  return { order, tracking, payment };
}

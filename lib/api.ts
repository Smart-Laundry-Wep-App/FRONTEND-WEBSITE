/**
 * SCA Smart Laundry - API Client Utility
 * Menggunakan proxy same-origin `/api` dan autentikasi cookie HttpOnly (`sca_session`)
 * sehingga JWT tidak pernah disimpan di localStorage (aman terhadap XSS).
 */

export const API_BASE_URL = "/api";

const LEGACY_TOKEN_KEY = "sca_auth_token";
const USER_KEY = "sca_auth_user";

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: any;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  normalizedRole?: string;
  phone?: string;
  branch?: string;
  avatar?: string;
}

export interface LoginResponseData {
  token?: string;
  user: UserProfile;
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export const getAuthToken = (): string | null => {
  // Token dikelola melalui HttpOnly cookie oleh backend, tidak diekspos ke JS.
  return null;
};

export const getAuthUser = (): UserProfile | null => {
  if (typeof window === "undefined") return null;
  const userJson = localStorage.getItem(USER_KEY);
  if (!userJson) return null;
  try {
    return JSON.parse(userJson) as UserProfile;
  } catch {
    return null;
  }
};

export const setAuthUser = (user: UserProfile): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const setAuthSession = (_token: string | null, user: UserProfile): void => {
  setAuthUser(user);
};

export const clearAuthSession = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const isAuthenticated = (): boolean => {
  return Boolean(getAuthUser());
};

/**
 * Core HTTP Request Wrapper using native fetch with credentials: "include"
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { params, headers, ...restOptions } = options;

  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  let url = `${API_BASE_URL}${normalizedEndpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.append(key, String(val));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes("?") ? "&" : "?") + queryString;
    }
  }

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };

  if (restOptions.body && !(restOptions.body instanceof FormData)) {
    requestHeaders["Content-Type"] = "application/json";
  }

  const mergedHeaders = {
    ...requestHeaders,
    ...((headers as Record<string, string>) || {}),
  };

  try {
    const response = await fetch(url, {
      ...restOptions,
      credentials: "include",
      headers: mergedHeaders,
    });

    const contentType = response.headers.get("content-type");
    let result: any = null;

    if (contentType && contentType.includes("application/json")) {
      result = await response.json();
    } else {
      const text = await response.text();
      result = { success: response.ok, message: text, data: null };
    }

    if (!response.ok) {
      if (
        response.status === 401 &&
        typeof window !== "undefined" &&
        !normalizedEndpoint.startsWith("/auth/login") &&
        window.location.pathname !== "/login"
      ) {
        clearAuthSession();
        window.location.assign("/login");
      }
      const errorMessage =
        result?.message ||
        (response.status === 404 || response.status === 502 || response.status === 504
          ? "Endpoint API Backend belum terhubung atau server backend sedang nonaktif. Pastikan BACKEND_INTERNAL_URL sudah diatur."
          : `HTTP Error ${response.status}: ${response.statusText}`);
      const error: any = new Error(errorMessage);
      error.status = response.status;
      error.data = result;
      throw error;
    }

    return result as ApiResponse<T>;
  } catch (err: any) {
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      throw new Error(
        "Gagal terhubung ke server backend. Pastikan server backend sedang berjalan."
      );
    }
    throw err;
  }
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "GET" }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "DELETE" }),
};

export const authApi = {
  login: async (credentials: {
    identifier?: string;
    username?: string;
    email?: string;
    password: string;
  }) => {
    const response = await api.post<LoginResponseData>("/auth/login", credentials);
    if (response.data?.user) {
      setAuthUser(response.data.user);
    }
    return response;
  },

  getMe: async () => {
    const response = await api.get<UserProfile>("/auth/me");
    if (response.data) {
      setAuthUser(response.data);
    }
    return response;
  },

  logout: async () => {
    try {
      await api.post("/auth/logout", {});
    } catch {
      // Tetap bersihkan state lokal meskipun koneksi gagal
    }
    clearAuthSession();
  },
};

export default api;

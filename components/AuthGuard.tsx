"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authApi, clearAuthSession, getAuthUser, setAuthUser } from "@/lib/api";

function hasAdminRole(user: { role?: string; normalizedRole?: string } | null): boolean {
  if (!user) return false;
  const role = String(user.role || "").toLowerCase();
  return (
    user.normalizedRole === "ADMIN" ||
    role.includes("admin") ||
    role.includes("kasir") ||
    role.includes("operator")
  );
}

export default function AdminAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const cached = getAuthUser();
    if (hasAdminRole(cached)) {
      setReady(true);
    }

    async function verifySession() {
      try {
        const res = await authApi.getMe();
        const user = res?.data;

        if (!user || !hasAdminRole(user)) {
          await authApi.logout();
          if (active) router.replace("/login");
          return;
        }

        setAuthUser(user);
        if (active) setReady(true);
      } catch {
        clearAuthSession();
        if (active) router.replace("/login");
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [router]);

  if (!ready) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "#475569" }}>
        Memeriksa sesi admin...
      </div>
    );
  }

  return <>{children}</>;
}

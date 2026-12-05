"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authApi, clearAuthSession, setAuthUser } from "@/lib/api";

export default function AdminAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const res = await authApi.getMe();
        const user = res?.data;
        const role = String(user?.role || "").toLowerCase();
        const isAdmin =
          user?.normalizedRole === "ADMIN" ||
          role.includes("admin") ||
          role.includes("kasir") ||
          role.includes("operator");

        if (!user || !isAdmin) {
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
      <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
        Memeriksa sesi admin...
      </div>
    );
  }

  return <>{children}</>;
}

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getAuthToken, getAuthUser, clearAuthSession } from "@/lib/api";

export default function AdminAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    const user = getAuthUser();
    const role = String(user?.role || "").toLowerCase();
    const isAdmin =
      role.includes("admin") || role.includes("kasir") || role.includes("operator");

    if (!token || (user && !isAdmin)) {
      clearAuthSession();
      router.replace("/login");
      return;
    }
    setReady(true);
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

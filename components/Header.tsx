"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CircleUserRound } from "lucide-react";
import { getAuthUser } from "@/lib/api";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  hide?: boolean;
}

export default function Header({ title, subtitle, hide = false }: HeaderProps) {
  const [adminName, setAdminName] = useState("Super Admin");

  useEffect(() => {
    const user = getAuthUser();
    if (user?.name) {
      setAdminName(user.name);
    }
  }, []);

  return (
    <header className={`page-header ${hide ? "header-empty" : ""}`}>
      {!hide && (
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      <div className="header-account">
        <Link
          href="/notifikasi"
          aria-label="Notifikasi"
          style={{ color: "inherit", display: "inline-flex", alignItems: "center" }}
        >
          <Bell size={28} strokeWidth={1.9} />
        </Link>
        <Link
          href="/profil-admin"
          aria-label="Buka Profil Admin"
          title="Profil Admin"
          style={{ color: "inherit", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
        >
          <span><CircleUserRound size={28} strokeWidth={1.9} />{adminName}</span>
        </Link>
      </div>
    </header>
  );
}

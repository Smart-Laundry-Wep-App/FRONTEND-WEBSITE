import type { Metadata } from "next";
import { Lexend_Exa, Mukta_Mahee } from "next/font/google";
import "./globals.css";

const lexendExa = Lexend_Exa({
  subsets: ["latin"],
  display: "swap",
  weight: ["600", "700"],
  variable: "--font-lexend",
});

const muktaMahee = Mukta_Mahee({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "600", "700"],
  variable: "--font-mukta",
});

export const metadata: Metadata = {
  title: "SCA Smart Laundry",
  description: "Admin dashboard SCA Smart Laundry",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${lexendExa.variable} ${muktaMahee.variable}`}
      suppressHydrationWarning
    >
      <body className={muktaMahee.className} suppressHydrationWarning>{children}</body>
    </html>
  );
}

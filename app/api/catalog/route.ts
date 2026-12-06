import { NextResponse } from "next/server";
import {
  getCachedOperationalHours,
  getCachedPublicServices,
} from "@/lib/dal";

export const revalidate = 60;

export async function GET() {
  try {
    const [services, operationalHours] = await Promise.all([
      getCachedPublicServices(),
      getCachedOperationalHours(),
    ]);

    return NextResponse.json(
      {
        success: true,
        status: "success",
        message: "Katalog publik berhasil dimuat (cache revalidate 60 detik).",
        data: {
          services,
          operationalHours,
          cacheRevalidateSeconds: 60,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        status: "error",
        message: "Gagal memuat katalog publik.",
      },
      { status: 500 }
    );
  }
}

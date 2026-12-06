import { NextResponse } from "next/server";
import type { AugmentedNextRequest } from "@/types/request";
import { augmentAuthenticatedRequest } from "@/lib/auth-request";
import {
  FileValidationError,
  validateAndUploadImage,
} from "@/lib/services/upload.service";

export async function POST(request: AugmentedNextRequest) {
  try {
    // Proteksi CSRF sederhana selaras dengan backend middleware
    if (!request.headers.get("x-requested-with")) {
      return NextResponse.json(
        {
          success: false,
          status: "error",
          message: "Header CSRF X-Requested-With diperlukan.",
        },
        { status: 403 }
      );
    }

    const user = await augmentAuthenticatedRequest(request);
    if (!user || request.role !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          status: "error",
          message: "Akses ditolak. Hanya Admin terautentikasi yang dapat mengunggah berkas.",
        },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          status: "error",
          message: "Berkas gambar (field 'file') wajib dikirim.",
        },
        { status: 400 }
      );
    }

    const uploaded = await validateAndUploadImage(file, "admin-avatars", user.userId);

    return NextResponse.json(
      {
        success: true,
        status: "success",
        message: "Berkas berhasil divalidasi dan diunggah ke Vercel Blob.",
        data: uploaded,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof FileValidationError) {
      return NextResponse.json(
        {
          success: false,
          status: "error",
          message: err.message,
        },
        { status: err.statusCode }
      );
    }

    return NextResponse.json(
      {
        success: false,
        status: "error",
        message: "Gagal mengunggah berkas ke cloud storage.",
      },
      { status: 500 }
    );
  }
}

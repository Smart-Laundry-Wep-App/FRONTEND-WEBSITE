import { put } from "@vercel/blob";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_FILE_BYTES,
  uploadMetaSchema,
} from "@/lib/schemas";

export class FileValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FileValidationError";
    this.statusCode = statusCode;
  }
}

export interface UploadedCloudFile {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
}

function hasValidImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    return riff === "RIFF" && webp === "WEBP";
  }
  return false;
}

function getExtensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

export async function validateAndUploadImage(
  file: File,
  folder = "admin-avatars",
  ownerId = "admin"
): Promise<UploadedCloudFile> {
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number])) {
    throw new FileValidationError(
      "Tipe berkas tidak diizinkan. Hanya menerima JPG, PNG, atau WEBP.",
      400
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new FileValidationError(
      "Ukuran berkas melebihi batas maksimum 2 MB.",
      413
    );
  }

  const parsedMeta = uploadMetaSchema.safeParse({
    mimeType: file.type,
    size: file.size,
  });
  if (!parsedMeta.success) {
    throw new FileValidationError(
      parsedMeta.error.issues[0]?.message || "Metadata berkas tidak valid.",
      400
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (!hasValidImageMagicBytes(bytes, file.type)) {
    throw new FileValidationError(
      "Isi berkas tidak sesuai dengan signature gambar (JPG/PNG/WEBP).",
      400
    );
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new FileValidationError(
      "Cloud storage (Vercel Blob) belum terkonfigurasi pada environment server.",
      503
    );
  }

  const ext = getExtensionForMime(file.type);
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, "");
  const pathname = `${folder}/${safeOwner}-${Date.now()}.${ext}`;

  const blob = await put(pathname, arrayBuffer, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: true,
  });

  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType: file.type,
    size: file.size,
  };
}

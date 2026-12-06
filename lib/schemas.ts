import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email Super Admin dan Password wajib diisi")
    .email("Format email tidak valid"),
  password: z.string().min(1, "Email Super Admin dan Password wajib diisi"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(100),
  email: z.string().trim().email("Format email tidak valid"),
  phone: z.string().trim().min(8, "Nomor kontak minimal 8 digit").max(25).optional().or(z.literal("")),
  branch: z.string().trim().max(120).optional().or(z.literal("")),
  avatar: z
    .string()
    .trim()
    .refine(
      (val) =>
        !val ||
        val.startsWith("https://") ||
        val.startsWith("/"),
      "URL foto profil harus menggunakan HTTPS atau path internal yang valid"
    )
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter").max(128),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi baru wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi kata sandi baru tidak cocok.",
    path: ["confirmPassword"],
  });

export const orderWeightSchema = z.object({
  weight: z.coerce
    .number({ message: "Berat harus berupa angka yang valid" })
    .positive("Berat cucian harus lebih besar dari 0 kg")
    .max(500, "Berat maksimal per transaksi adalah 500 kg"),
  status: z.string().trim().min(1).optional(),
});

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

export const uploadMetaSchema = z.object({
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES, {
    message: "Format berkas tidak didukung. Gunakan JPG, PNG, atau WEBP.",
  }),
  size: z
    .number()
    .int()
    .positive("Ukuran berkas tidak valid")
    .max(MAX_UPLOAD_FILE_BYTES, "Ukuran berkas melebihi batas maksimum 2 MB"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

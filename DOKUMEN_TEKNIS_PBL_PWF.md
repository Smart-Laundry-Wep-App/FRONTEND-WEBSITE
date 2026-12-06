# Dokumen Spesifikasi Teknis PBL — Pemrograman Web Framework (PWF)
**Proyek:** SCA Smart Laundry — Admin Web Platform & Multi-Platform Ecosystem

---

## A. Identitas & Ruang Lingkup Proyek

### 1. Topik Proyek
- **Judul:** **SCA Smart Laundry Management System**
- **Deskripsi Singkat:** Sistem manajemen operasional laundry berbasis web (Next.js App Router) untuk administrator/kasir dan aplikasi mobile (Flutter Android) untuk pelanggan, terintegrasi dengan RESTful Backend API (Express.js), database relasional MySQL 8, Vercel Blob untuk penyimpanan foto profil cloud, serta payment gateway Midtrans Sandbox.

### 2. Batasan Proyek
1. **Batasan Hak Akses Peran (Role):**
   - **Super Admin / Admin (`ADMIN`):** Mengakses dashboard analitik, mengelola pesanan (termasuk input berat `"Timbang di Toko"`, status pengerjaan, dan penghapusan terbatas), mengelola layanan & harga, mengelola promo, memverifikasi pembayaran, memantau tracking driver, mengirim notifikasi, mengelola profil admin & unggah foto profil.
   - **Pelanggan (`USER`):** Login melalui aplikasi mobile/API, melihat katalog layanan & promo, membuat pesanan, melihat riwayat & detail pelacakan **miliknya sendiri**, serta memulai transaksi Midtrans Sandbox.
   - **Pembatasan Silang:** Akun pelanggan (`USER`) ditolak masuk ke portal Web Admin (`app/(admin)/*`) dan ditolak mengakses endpoint khusus Admin (`403 Forbidden`).
2. **Batasan Ruang Lingkup Fitur:**
   - Web Admin fokus pada manajemen operasional & pelaporan kasir/super admin.
   - Pembayaran menggunakan mode **Midtrans Sandbox** (`MIDTRANS_IS_PRODUCTION=false`) untuk simulasi transaksi akademik.
3. **Aturan Otorisasi Spesifik Sistem:**
   - Autentikasi Web Admin memakai cookie `HttpOnly; SameSite=Lax` (`sca_session`) yang diverifikasi di `middleware.ts` serta di-revoke di tabel MySQL `revoked_tokens` saat logout.
   - Proteksi IDOR pada Data Access Layer (`lib/dal.ts`) dan Backend (`tracking.controller.js`, `order.controller.js`) memastikan pengguna non-Admin hanya dapat mengakses data miliknya sendiri (`user_id` check).
   - Pesanan yang sudah berstatus pembayaran `"Lunas"` tidak dapat dihapus (`409 Conflict` ledger guard).

### 3. Ekspektasi Sistem
1. **Target Performa Tampilan Data:**
   - Katalog layanan publik & jam operasional memanfaatkan **Next.js Data Cache** (`next: { revalidate: 60 }` dan `revalidate: 300` pada `lib/dal.ts` dan `app/api/catalog/route.ts`).
   - Query backend memakai `mysql2/promise` connection pool dan index komposit untuk listing pesanan & riwayat transaksi.
2. **Mekanisme Validasi Input:**
   - Validasi skema frontend menggunakan **React Hook Form** + **Zod** (`lib/schemas.ts`) pada login, update profil, dan ubah kata sandi.
   - Validasi berkas unggahan memeriksa ukuran maksimum (`2 MB`), whitelist MIME (`image/jpeg`, `image/png`, `image/webp`), dan **magic-byte signature** di `lib/services/upload.service.ts`.
   - Validasi whitelist field dan batas numerik dijalankan kembali di Backend (`order.validator.js` & controllers).
3. **Standar Keamanan Navigasi & Autentikasi:**
   - Proteksi rute admin dilakukan secara server-side melalui `middleware.ts` (redirect ke `/login` bila tanpa cookie sesi) dan `app/(admin)/kelola-pesanan/[id]/page.tsx` (verifikasi sesi + role sebelum render).
   - Cookie mutasi dilindungi pengecekan `Origin` & header CSRF `X-Requested-With`, tanpa pernah menyimpan JWT di `localStorage`.

---

## B. Pemetaan 22 Aspek Spesifikasi Teknis

| No | Aspek | Implementasi & Lokasi Berkas |
| :--- | :--- | :--- |
| **1** | **Side Rendering (SSR / CSR / RSC)** | **RSC / SSR:** `app/layout.tsx`, `app/page.tsx`, `app/login/page.tsx` (`revalidate = 300`), `app/(admin)/layout.tsx`, `app/(admin)/kelola-pesanan/[id]/page.tsx` (`force-dynamic`), `app/loading.tsx`, `app/not-found.tsx`, `app/(admin)/loading.tsx`.<br/>**CSR (`'use client'`):** `components/LoginForm.tsx`, `components/AuthGuard.tsx`, `components/Header.tsx`, `components/Sidebar.tsx`, `components/UI.tsx`, `app/error.tsx`, `app/(admin)/error.tsx`, serta halaman interaktif `(admin)/dashboard/page.tsx`, `kelola-pesanan/page.tsx`, `layanan-harga/page.tsx`, `info-promo/page.tsx`, `pembayaran/page.tsx`, `riwayat-transaksi/page.tsx`, `notifikasi/page.tsx`, `profil-admin/page.tsx`, `logout/page.tsx`. |
| **2** | **Hierarchy Component** | `RootLayout (app/layout.tsx)` -> `LoginPage (RSC)` -> `LoginForm (CSR)` ; dan `AdminLayout (app/(admin)/layout.tsx)` -> `AdminAuthGuard (components/AuthGuard.tsx)` -> `Sidebar (components/Sidebar.tsx)` + `Header (components/Header.tsx)` + Halaman Fitur -> komponen reusable `StatCard`, `SearchBox`, `PrimaryButton`, `Pills`, `EmptyTable`, `Pagination`, `ProfileIcon`, `InputField` (`components/UI.tsx`). |
| **3** | **App Router** | Menggunakan folder `app/` sebagai dasar folder-based routing (`next@16.5.0`). |
| **4** | **Special Files** | Lengkap: `app/layout.tsx`, `app/page.tsx`, `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx`, serta `app/(admin)/layout.tsx`, `app/(admin)/loading.tsx`, `app/(admin)/error.tsx`. |
| **5** | **Dynamic Routes & Route Groups** | **Route Group:** `app/(admin)/...` untuk mengelompokkan halaman terautentikasi.<br/>**Dynamic Route:** `app/(admin)/kelola-pesanan/[id]/page.tsx` untuk detail pesanan, tracking, dan pembayaran per ID pesanan. |
| **6** | **State Management** | State lokal form, modal, filter tabel, dan pagination menggunakan `useState` di halaman `(admin)/*` serta `useForm` pada `LoginForm.tsx` dan `profil-admin/page.tsx`. |
| **7** | **React Hooks** | Menggunakan `useState`, `useEffect`, `useMemo`, `useRef` di halaman & komponen (`kelola-pesanan`, `profil-admin`, `components/UI.tsx`, `Header.tsx`). |
| **8** | **Sistem Caching** | Menerapkan Next.js Data Cache pada `lib/dal.ts` (`getCachedPublicServices` dengan `next: { revalidate: 60 }`, `getCachedOperationalHours` dengan `next: { revalidate: 300 }`), `app/login/page.tsx` (`revalidate = 300`), dan `app/api/catalog/route.ts` (`revalidate = 60`). |
| **9** | **Integrasi FE & BE** | Next.js terhubung ke MySQL 8 melalui Server Components (`lib/dal.ts`) serta same-origin rewrite proxy `/api/:path*` (`next.config.mjs`) menuju Backend Express + `mysql2` di Railway. |
| **10** | **Middleware** | `middleware.ts` memverifikasi keberadaan cookie `sca_session` untuk `/dashboard/*`, `/kelola-pesanan/*`, `/pembayaran/*`, `/riwayat-transaksi/*`, `/info-promo/*`, `/layanan-harga/*`, `/notifikasi/*`, `/profil-admin/*` dan me-redirect ke `/login` jika belum login. |
| **11** | **Modular Routing** | Route API modular di Next.js (`app/api/upload/route.ts`, `app/api/catalog/route.ts`) dengan business logic terpisah di `lib/services/upload.service.ts` dan `lib/dal.ts`; serta modul REST API Express di `BACKEND/src/routes/*.routes.js` & `BACKEND/src/controllers/*.controller.js`. |
| **12** | **Augmentasi Request** | Deklarasi tipe `types/request.d.ts` (`AugmentedNextRequest`, global `Request.user` & `Request.role`) dan helper runtime `lib/auth-request.ts` (`augmentAuthenticatedRequest`) yang dipakai pada `app/api/upload/route.ts`. |
| **13** | **Standarisasi Response** | Seluruh response API (Next.js `/api/upload`, `/api/catalog` & Backend `BACKEND/src/utils/response.js`) memakai format konsisten `{ success, status, message, data }` (serta `errors`/`field` saat validasi gagal). |
| **14** | **Asynchronous vs Synchronous** | **Asynchronous:** query pool MySQL (`db.js`), `fetch` API & proxy, hashing `bcryptjs`, upload cloud `@vercel/blob` (`put()`), `cookies()`, `await params`.<br/>**Synchronous:** validasi skema Zod (`safeParse`, `zodResolver`), normalisasi role (`normalizeAppRole`), pemfilteran array/pagination (`useMemo`), formatting Rupiah (`Intl.NumberFormat`), pengecekan magic-byte file. |
| **15** | **Konektivitas Database** | Connection pooling singleton `mysql2/promise` + helper transaksi ACID (`withTransaction`) di `BACKEND/src/models/db.js` menuju MySQL 8 InnoDB (13 tabel). |
| **16** | **Authentication & Authorization** | Cookie `HttpOnly` (`sca_session`) + JWT (`jsonwebtoken`) + revocation `revoked_tokens` di MySQL + pemisahan role `ADMIN` vs `USER` (`middleware.ts` & `BACKEND/src/middlewares/auth.middleware.js`). |
| **17** | **Data Access Layer** | `lib/dal.ts` memusatkan query server-side (`getAuthorizedOrderById`, `getCachedPublicServices`, `getCachedOperationalHours`) lengkap dengan pengecekan kepemilikan `role` dan `user_id`. |
| **18** | **Form & Schema Validation** | Menggunakan **React Hook Form** (`react-hook-form` + `@hookform/resolvers/zod`) dan skema **Zod** (`lib/schemas.ts`) pada `components/LoginForm.tsx` dan `app/(admin)/profil-admin/page.tsx`. |
| **19** | **File Upload Management** | Fitur unggah foto profil admin pada `app/(admin)/profil-admin/page.tsx` memanggil `POST /api/upload` (`app/api/upload/route.ts` -> `lib/services/upload.service.ts`) ke **Vercel Blob** (`@vercel/blob`), lalu menyimpan URL HTTPS hasilnya ke MySQL via `PUT /api/profile`. |
| **20** | **Keamanan & Validasi File** | `lib/services/upload.service.ts` dan `lib/schemas.ts` membatasi ukuran file maksimal **2 MB**, hanya mengizinkan MIME `image/jpeg`, `image/png`, `image/webp`, memverifikasi header **magic bytes** file, dan mensyaratkan sesi Admin + header CSRF. |
| **21** | **Error Handling** | Pemisahan error di komponen (`app/error.tsx`, `app/(admin)/error.tsx`), route handler (`FileValidationError` -> `400`/`413`/`503`, `401`/`403` JSON), klien HTTP (`lib/api.ts`), dan global middleware Backend (`notFoundHandler` `404`, `errorHandler` `500`). |
| **22** | **Deployment** | Environment variable produksi dikonfigurasi terpisah di Vercel (`BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_API_URL`, `BLOB_READ_WRITE_TOKEN`) dan Railway (`MYSQL_URL`, `JWT_SECRET`, `MIDTRANS_SERVER_KEY`, `CORS_ORIGIN`), lolos production build dan live online. |

---

## C. Hierarki Komponen & Alur Async/Sync

```mermaid
flowchart TD
    Root["app/layout.tsx (RSC)"] --> LoginPage["app/login/page.tsx (RSC, revalidate=300)"]
    Root --> AdminLayout["app/(admin)/layout.tsx (RSC)"]
    LoginPage --> LoginForm["components/LoginForm.tsx (CSR + RHF + Zod)"]
    AdminLayout --> Guard["components/AuthGuard.tsx (CSR)"]
    Guard --> Sidebar["components/Sidebar.tsx (CSR)"]
    Guard --> AdminPages["app/(admin)/*/page.tsx (CSR)"]
    Guard --> OrderDetail["app/(admin)/kelola-pesanan/[id]/page.tsx (RSC + DAL)"]
    AdminPages --> UI["components/UI.tsx (CSR Reusable UI)"]
    AdminPages --> ApiClient["lib/api.ts (Async fetch proxy)"]
    OrderDetail --> DAL["lib/dal.ts (Async DAL + role/user_id filter)"]
```

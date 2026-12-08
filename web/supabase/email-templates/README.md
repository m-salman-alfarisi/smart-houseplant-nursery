# Panduan Konfigurasi Email & URL Redirect di Supabase

Agar email **Konfirmasi Akun**, **Lupa Password**, dan **Login Magic Link** tampil sesuai brand **Smart Houseplant Nursery** dan langsung mengarahkan pengguna ke website Vercel Anda:

## 1. Atur URL Redirect (Wajib)
Buka **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:**
  `https://smart-houseplant-nursery.vercel.app`
- **Redirect URLs** (tambahkan keduanya):
  - `https://smart-houseplant-nursery.vercel.app/**`
  - `http://localhost:3000/**`

## 2. Pasang Template Email Bahasa Indonesia
Buka **Supabase Dashboard → Authentication → Email Templates**:
1. **Confirm signup**
   - **Subject:** `Konfirmasi Akun Smart Houseplant Nursery Anda`
   - **Body:** Salin seluruh isi `confirm-signup.html`.
2. **Reset password**
   - **Subject:** `Reset Password Akun Smart Houseplant Nursery`
   - **Body:** Salin seluruh isi `reset-password.html`.
3. **Magic Link**
   - **Subject:** `Link Masuk Instan — Smart Houseplant Nursery`
   - **Body:** Salin seluruh isi `magic-link.html`.

> **Catatan Best Practice (SMTP Produksi):**
> Email bawaan Supabase dibatasi sekitar 2–4 email/jam untuk pengujian. Untuk pemakaian publik atau kelompok besar, hubungkan **Custom SMTP gratis** (misalnya Resend atau Brevo) di **Project Settings → Authentication → SMTP Settings**.

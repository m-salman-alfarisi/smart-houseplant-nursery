export const PRODUCTION_SITE_URL = "https://smart-houseplant-nursery.vercel.app";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || PRODUCTION_SITE_URL).replace(/\/+$/, "");
}

export function safeNextPath(raw: string | null, fallback = "/dashboard"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return fallback;
  }
  return raw;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau password salah. Periksa kembali data Anda.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email Anda belum dikonfirmasi. Silakan cek kotak masuk/spam atau klik kirim ulang konfirmasi.";
  }
  if (lower.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda atau gunakan fitur Lupa Password.";
  }
  if (lower.includes("password should be at least")) {
    return "Password minimal 6 karakter.";
  }
  if (lower.includes("rate limit") || lower.includes("for security purposes")) {
    return "Terlalu banyak permintaan. Tunggu 1 menit lalu coba lagi.";
  }
  if (lower.includes("expired") || lower.includes("otp_expired") || lower.includes("invalid")) {
    return "Tautan verifikasi sudah kedaluwarsa atau tidak valid. Silakan minta tautan baru.";
  }
  return message;
}

"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  Sprout,
  User,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSiteUrl, translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "forgot" | "verify_sent";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResendHint, setShowResendHint] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const err = searchParams.get("error");
    const resetOk = searchParams.get("reset");
    if (err === "link_invalid") {
      setMessage({
        type: "err",
        text: "Tautan konfirmasi atau reset password sudah kedaluwarsa / tidak valid. Silakan minta ulang.",
      });
    } else if (resetOk === "1") {
      setMessage({
        type: "ok",
        text: "Password berhasil diperbarui! Silakan masuk menggunakan password baru Anda.",
      });
    }
  }, [searchParams]);

  const handleGoogleLogin = async () => {
    setMessage(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${getSiteUrl()}/auth/callback?next=/dashboard`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error
            ? translateAuthError(err.message)
            : "Gagal menghubungkan ke Google Sign-In. Pastikan provider Google aktif di Supabase.",
      });
      setGoogleLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setResending(true);
    setMessage(null);
    try {
      const supabase = createClient();
      const siteUrl = getSiteUrl();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard?verified=1`,
        },
      });
      if (error) throw error;
      setMessage({
        type: "ok",
        text: `Email konfirmasi baru telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder Spam.`,
      });
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error
            ? translateAuthError(err.message)
            : "Gagal mengirim ulang email konfirmasi.",
      });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setShowResendHint(false);
    setLoading(true);

    try {
      const supabase = createClient();
      const siteUrl = getSiteUrl();
      const cleanEmail = email.trim();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setShowResendHint(true);
          }
          throw error;
        }
        router.push("/dashboard?welcome=1");
        router.refresh();
      } else if (mode === "register") {
        if (password !== confirmPassword) {
          throw new Error("Konfirmasi password tidak cocok.");
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || undefined,
            },
            emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard?verified=1`,
          },
        });
        if (error) throw error;

        // Jika email sudah terdaftar sebelumnya (termasuk lewat Google),
        // Supabase mengembalikan identities kosong tanpa mengirim email baru
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setMessage({
            type: "err",
            text: "Email ini sudah terdaftar (termasuk jika sebelumnya login lewat Google). Silakan langsung Masuk Akun atau klik Masuk dengan Google.",
          });
          setMode("login");
          return;
        }

        // Jika Supabase Confirm Email dimatikan, session langsung terbentuk -> langsung ke dashboard
        if (data.session) {
          router.push("/dashboard?verified=1");
          router.refresh();
          return;
        }

        // Jika Confirm Email aktif -> tampilkan layar instruksi cek email
        setMode("verify_sent");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
        });
        if (error) throw error;
        setMessage({
          type: "ok",
          text: `Tautan reset password telah dikirim ke ${cleanEmail}. Silakan cek kotak masuk atau folder Spam.`,
        });
      }
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error
            ? translateAuthError(err.message)
            : "Terjadi kesalahan autentikasi. Pastikan koneksi internet aktif.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#DCEAE0] bg-white/95 p-7 shadow-xl backdrop-blur-md dark:border-[#1E352F] dark:bg-[#11201C]/95">
      {/* Brand */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm dark:bg-emerald-900/50 dark:text-emerald-300">
          <Sprout className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Smart Houseplant Nursery
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Dashboard IoT Iklim Mikro &amp; Keamanan Tangki Air untuk Anggrek Bulan dan Tanaman Hias
          Rumahan (Wokwi • Blynk • Vercel)
        </p>
      </div>

      {/* Screen: Konfirmasi Email Terkirim */}
      {mode === "verify_sent" ? (
        <div className="mt-6 space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
            <MailCheck className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Cek Email Konfirmasi Anda
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Kami telah mengirim tautan aktivasi akun ke{" "}
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">{email}</span>.
              Klik tombol konfirmasi di email tersebut untuk langsung masuk ke dashboard Anda.
            </p>
          </div>

          {message && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                message.type === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-[#E8F5EE] px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
              {resending ? "Mengirim ulang..." : "Kirim Ulang Email Konfirmasi"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage(null);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Halaman Login
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mode Switcher */}
          {(mode === "login" || mode === "register") && (
            <div className="mt-6 grid grid-cols-2 rounded-2xl bg-[#F2F7F4] p-1 dark:bg-[#0B1613]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage(null);
                  setShowResendHint(false);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-emerald-700 shadow-sm dark:bg-[#162B25] dark:text-emerald-300"
                    : "text-slate-500"
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setMessage(null);
                  setShowResendHint(false);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-emerald-700 shadow-sm dark:bg-[#162B25] dark:text-emerald-300"
                    : "text-slate-500"
                }`}
              >
                Daftar Baru
              </button>
            </div>
          )}

          {mode === "forgot" && (
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#F2F7F4] px-3.5 py-2.5 dark:bg-[#0B1613]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <KeyRound className="h-4 w-4 text-emerald-600" />
                Reset Password Akun
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali
              </button>
            </div>
          )}

          {message && (
            <div
              className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                message.type === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              }`}
            >
              <div className="flex items-start gap-2">
                {message.type === "ok" && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <span>{message.text}</span>
              </div>
              {showResendHint && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  className="mt-2 inline-flex items-center gap-1.5 font-bold text-red-800 underline dark:text-red-200"
                >
                  <RefreshCw className={`h-3 w-3 ${resending ? "animate-spin" : ""}`} />
                  {resending ? "Mengirim..." : "Kirim ulang email konfirmasi"}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === "register" && (
              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nama Lengkap
                </span>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Contoh: Salman Alfarisi"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E6DA] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
                  />
                </div>
              </label>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email
              </span>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E6DA] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
                />
              </div>
            </label>

            {(mode === "login" || mode === "register") && (
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </span>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setMessage(null);
                      }}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Lupa password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E6DA] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
                  />
                </div>
              </label>
            )}

            {mode === "register" && (
              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Konfirmasi Password
                </span>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Ulangi password Anda"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E6DA] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
                  />
                </div>
              </label>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Dashboard"
                : mode === "register"
                ? "Buat Akun & Kirim Verifikasi"
                : "Kirim Link Reset Password"}
              <ArrowRight className="h-4 w-4" />
            </button>

            {(mode === "login" || mode === "register") && (
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading || googleLoading}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#D4E6DA] bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-emerald-400 hover:bg-slate-50 disabled:opacity-60 dark:border-[#1E352F] dark:bg-[#0B1613] dark:text-slate-100 dark:hover:bg-[#132620]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {googleLoading
                  ? "Mengarahkan ke Google..."
                  : mode === "register"
                  ? "Daftar dengan Google"
                  : "Masuk dengan Google"}
              </button>
            )}
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E1ECE4] dark:bg-[#1E352F]" />
            <span className="text-[11px] font-medium text-slate-400">ATAU COBA LANGSUNG</span>
            <div className="h-px flex-1 bg-[#E1ECE4] dark:bg-[#1E352F]" />
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard?demo=1")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-[#E8F5EE] px-4 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            <FlaskConical className="h-4 w-4" />
            Masuk Mode Demo Instan (Tanpa Akun/Token)
          </button>
        </>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-700/20" />
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-3xl border border-[#DCEAE0] bg-white/80 dark:border-[#1E352F] dark:bg-[#11201C]" />
        }
      >
        <LoginFormContent />
      </Suspense>
    </div>
  );
}

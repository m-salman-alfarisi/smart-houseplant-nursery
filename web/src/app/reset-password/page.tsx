"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock, Sprout } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password baru tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) throw updateErr;

      router.push("/dashboard?reset=1");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? translateAuthError(err.message)
          : "Sesi reset password tidak valid atau sudah kedaluwarsa. Silakan minta ulang dari halaman login."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-300/25 blur-3xl dark:bg-emerald-700/20" />
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#DCEAE0] bg-white/95 p-7 shadow-xl backdrop-blur-md dark:border-[#1E352F] dark:bg-[#11201C]/95">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <KeyRound className="h-6 w-6" />
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Sprout className="h-4 w-4" />
            Smart Houseplant Nursery
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            Buat Password Baru
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Masukkan password baru untuk mengamankan akun perangkat IoT Anda.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleReset} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password Baru
            </span>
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

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ulangi Password Baru
            </span>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Ketik ulang password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D4E6DA] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-[#1E352F] dark:bg-[#0B1613]"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {loading ? "Menyimpan..." : "Simpan Password & Masuk Dashboard"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

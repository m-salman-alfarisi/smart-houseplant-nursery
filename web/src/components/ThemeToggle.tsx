"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("son-theme");
    const isDark = stored === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("son-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti Tema Light/Dark"
      className="relative inline-flex h-9 w-16 items-center rounded-full border border-[#D4E6DA] bg-white p-1 shadow-sm transition-colors hover:border-emerald-400 dark:border-[#1E352F] dark:bg-[#11201C]"
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-200 ${
          dark
            ? "translate-x-7 bg-emerald-500 text-white"
            : "translate-x-0 bg-emerald-100 text-emerald-700"
        }`}
      >
        {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </span>
    </button>
  );
}

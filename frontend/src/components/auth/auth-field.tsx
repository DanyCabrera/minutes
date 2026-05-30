"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

interface AuthFieldProps {
  id: string;
  type: "email" | "password";
  placeholder: string;
  autoComplete?: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: "email" | "text";
}

export function AuthField({
  id,
  type,
  placeholder,
  autoComplete,
  value,
  onChange,
  inputMode,
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="relative">
      <div
        className={cn(
          "pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors duration-200",
          focused ? "text-blue-400" : "text-white/30",
        )}
      >
        {isPassword ? <LockIcon /> : <MailIcon />}
      </div>

      <input
        id={id}
        type={isPassword && showPwd ? "text" : type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        aria-label={placeholder}
        spellCheck={false}
        className={cn(
          "h-11 w-full rounded-lg border bg-[#1a1a1a] pr-4 pl-10 text-sm text-white/90 outline-none transition-all duration-200",
          "placeholder:text-white/30",
          focused
            ? "border-blue-500/60 ring-2 ring-blue-500/15"
            : "border-white/8 hover:border-white/14",
          isPassword && "pr-10",
        )}
      />

      {isPassword && (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShowPwd((v) => !v)}
          className="absolute top-1/2 right-3.5 -translate-y-1/2 text-white/30 transition-colors hover:text-white/55"
          aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
        >
          <EyeIcon open={showPwd} />
        </button>
      )}
    </div>
  );
}

export function AuthError({ message, errorKey }: { message: string; errorKey: number }) {
  return (
    <p
      key={errorKey}
      role="alert"
      aria-live="assertive"
      className="text-center text-sm font-medium tracking-wide text-red-400"
      style={{ animation: "authShake 0.4s ease" }}
    >
      {message}
    </p>
  );
}

export function AuthSubmitButton({
  loading,
  label,
  loadingLabel,
}: {
  loading: boolean;
  label: string;
  loadingLabel: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={cn(
        "flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold text-white transition-all duration-200",
        "bg-blue-600 hover:bg-blue-500 active:scale-[0.99]",
        loading && "cursor-not-allowed opacity-60",
      )}
    >
      {loading ? loadingLabel : label}
    </button>
  );
}

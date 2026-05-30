import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

function AuthLogo() {
  return (
    <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center" aria-hidden="true">
      <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
        <circle cx="28" cy="28" r="26" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
        <circle cx="28" cy="28" r="20" fill="rgba(255,255,255,0.04)" />
        <path
          d="M28 8a20 20 0 0 1 0 40"
          stroke="url(#authLogoGradient)"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <defs>
          <linearGradient id="authLogoGradient" x1="8" y1="28" x2="48" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#38bdf8" />
            <stop offset="1" stopColor="#2563eb" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function AuthBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full opacity-[0.35]" preserveAspectRatio="none">
        <line x1="50%" y1="50%" x2="6%" y2="8%" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="50%" y1="50%" x2="94%" y2="8%" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="50%" y1="50%" x2="6%" y2="92%" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="50%" y1="50%" x2="94%" y2="92%" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      </svg>

      {[
        { top: "6%", left: "5%" },
        { top: "6%", right: "5%" },
        { bottom: "6%", left: "5%" },
        { bottom: "6%", right: "5%" },
      ].map((pos, i) => (
        <div
          key={i}
          className="absolute h-10 w-14 rounded-md border border-white/6 bg-white/2"
          style={pos}
        >
          <div className="absolute top-1.5 left-1.5 h-1 w-1 rounded-full bg-white/20" />
          <div className="absolute top-1.5 right-1.5 h-1 w-1 rounded-full bg-white/20" />
        </div>
      ))}
    </div>
  );
}

interface AuthShellProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function AuthShell({ title, subtitle, children, footer, className }: AuthShellProps) {
  return (
    <div className="auth-page fixed inset-0 overflow-auto bg-[#050505]">
      <AuthBackground />

      <main className="relative flex min-h-full items-center justify-center px-4 py-16 sm:px-6">
        <div
          className={cn("w-full max-w-[420px]", className)}
          style={{ animation: "authFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both" }}
        >
          <div className="rounded-2xl border border-white/8 bg-[#121212] px-8 py-10 shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:px-10">
            <AuthLogo />

            <h1 className="text-center text-2xl font-semibold tracking-tight text-white">{title}</h1>

            {subtitle && (
              <div className="mt-2 text-center text-sm text-white/45">{subtitle}</div>
            )}

            <div className="mt-8">{children}</div>

            {footer && <div className="mt-8">{footer}</div>}
          </div>

          <p className="mt-6 text-center text-[11px] tracking-wide text-white/25">
            Verificación en dos pasos obligatoria para administradores
          </p>
        </div>
      </main>
    </div>
  );
}

interface AuthLinkProps {
  prompt: string;
  href: string;
  label: string;
}

export function AuthLink({ prompt, href, label }: AuthLinkProps) {
  return (
    <p className="text-center text-sm text-white/45">
      {prompt}{" "}
      <Link
        href={href}
        className="font-medium text-white/80 transition-colors hover:text-white"
      >
        {label}
      </Link>
    </p>
  );
}

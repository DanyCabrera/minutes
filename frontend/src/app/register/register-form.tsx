"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthError, AuthField, AuthSubmitButton } from "@/components/auth/auth-field";
import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import {
  isValidEmail,
  isValidNewPassword,
  sanitizeEmailInput,
  sanitizePasswordInput,
} from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";
import { compactAuthError } from "@/lib/supabase-auth-errors";

function SuccessState() {
  return (
    <div
      className="flex flex-col items-center gap-4 py-2 text-center"
      style={{ animation: "authFadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) both" }}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <div>
        <h2 className="text-lg font-semibold text-white">Listo</h2>
        <p className="mt-1 text-sm text-white/45">Revisa tu correo.</p>
      </div>
      <Link
        href="/login"
        className="text-sm font-medium text-white/70 transition-colors hover:text-white"
      >
        Iniciar sesión
      </Link>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  function addError(msg: string) {
    setError(msg);
    setErrorKey((k) => k + 1);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      addError("Inválido");
      return;
    }
    if (!isValidNewPassword(password)) {
      addError("Inválido");
      return;
    }
    if (password !== password2) {
      addError("Inválido");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signError } = await supabase.auth.signUp({ email, password });
      if (signError) {
        addError(compactAuthError(signError.message));
        return;
      }
      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }
      setSuccess(true);
    } catch (err) {
      addError(compactAuthError(err instanceof Error ? err.message : "Inválido"));
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <AuthShell title="Cuenta creada">
        <SuccessState />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Crear cuenta"
      subtitle={<AuthLink prompt="¿Ya tienes cuenta?" href="/login" label="Inicia sesión" />}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <AuthField
          id="reg-email"
          type="email"
          placeholder="Correo electrónico"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(v) => setEmail(sanitizeEmailInput(v))}
        />
        <AuthField
          id="reg-password"
          type="password"
          placeholder="Contraseña"
          autoComplete="new-password"
          value={password}
          onChange={(v) => setPassword(sanitizePasswordInput(v))}
        />
        <AuthField
          id="reg-password2"
          type="password"
          placeholder="Repetir contraseña"
          autoComplete="new-password"
          value={password2}
          onChange={(v) => setPassword2(sanitizePasswordInput(v))}
        />

        {error && <AuthError message={error} errorKey={errorKey} />}

        <AuthSubmitButton loading={loading} label="Registrarse" loadingLabel="Creando…" />
      </form>
    </AuthShell>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";

import { AuthError, AuthField, AuthSubmitButton } from "@/components/auth/auth-field";
import { AuthLink, AuthShell } from "@/components/auth/auth-shell";
import { isInviteOnlyMode } from "@/lib/env";
import { resolveSafePostLoginRedirect } from "@/lib/post-login-redirect";
import { compactAuthError } from "@/lib/supabase-auth-errors";
import {
  isValidEmail,
  isValidLoginPassword,
  sanitizeEmailInput,
  sanitizePasswordInput,
} from "@/lib/auth/validation";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = resolveSafePostLoginRedirect(searchParams.get("next"));
  const inviteOnlyNotice = searchParams.get("notice") === "invite_only";
  const showRegisterLink = !isInviteOnlyMode();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const paramError = searchParams.get("error");
  const urlError = paramError ? compactAuthError(paramError) : null;
  const error = formError ?? urlError;

  useEffect(() => {
    if (!paramError) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("error");
    const q = params.toString();
    router.replace(q ? `/login?${q}` : "/login");
  }, [paramError, searchParams, router]);

  function addError(msg: string) {
    setFormError(msg);
    setErrorKey((k) => k + 1);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!isValidEmail(email)) {
      addError("Inválido");
      return;
    }
    if (!isValidLoginPassword(password)) {
      addError("Inválido");
      return;
    }

    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result?.ok || result.error) {
        addError(compactAuthError(result?.error ?? "Inválido"));
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      addError(compactAuthError(err instanceof Error ? err.message : "Inválido"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Bienvenido"
      subtitle={
        showRegisterLink ? (
          <AuthLink prompt="¿No tienes cuenta?" href="/register" label="Regístrate" />
        ) : undefined
      }
    >
      {inviteOnlyNotice && (
        <p className="mb-5 text-center text-xs text-white/40">
          El autorregistro está cerrado.
        </p>
      )}

      <form onSubmit={handleLogin} className="space-y-4" noValidate>
        <AuthField
          id="email"
          type="email"
          placeholder="Correo electrónico"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(v) => setEmail(sanitizeEmailInput(v))}
        />
        <AuthField
          id="password"
          type="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={(v) => setPassword(sanitizePasswordInput(v))}
        />

        {error && <AuthError message={error} errorKey={errorKey} />}

        <AuthSubmitButton loading={loading} label="Iniciar sesión" loadingLabel="Entrando…" />
      </form>
    </AuthShell>
  );
}

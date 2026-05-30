import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

import { APP_ROLE } from "../common/app-role";
import { RoleResolverService } from "../common/role-resolver.service";
import {
  isSupabaseAuthNetworkMessage,
  isSupabaseNetworkError,
  rethrowSupabaseNetworkError,
} from "../common/supabase-network";
import { createAnonSupabaseClient } from "../supabase/supabase";
import {
  getCachedAuthUser,
  setCachedAuthUser,
  verifySupabaseAccessToken,
  type RequestUser,
} from "./supabase-access-token";

export type { RequestUser };

export type AuthedRequest = Request & {
  accessToken: string;
  user: RequestUser;
};

function httpPath(req: Request): string {
  const r = req as Request & { originalUrl?: string };
  const raw = typeof r.originalUrl === "string" ? r.originalUrl : (req.url ?? "");
  const q = raw.indexOf("?");
  const path = q >= 0 ? raw.slice(0, q) : raw;
  return path.replace(/\/+$/, "") || "/";
}

/** Solo con `ADMIN_REQUIRE_AAL2=true` en entorno (activar cuando TOTP esté configurado en Supabase). */
function adminRequiresAal2Env(): boolean {
  return process.env.ADMIN_REQUIRE_AAL2?.trim() === "true";
}

/** Permite conocer el rol antes de exigir MFA (bootstrap del frontend). */
function isAdminMfaExempt(method: string, path: string): boolean {
  if (method !== "GET") return false;
  return path === "/api/users/me" || path === "/users/me";
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(private readonly roleResolver: RoleResolverService) {}

  private async enforceAdminMfaIfNeeded(
    token: string,
    user: RequestUser,
    aal: string | undefined,
    method: string,
    path: string,
  ): Promise<void> {
    if (!adminRequiresAal2Env() || isAdminMfaExempt(method, path)) return;
    const role = await this.roleResolver.resolve(token, user.sub);
    if (role === APP_ROLE.ADMIN && aal !== "aal2") {
      throw new ForbiddenException(
        "Los administradores deben completar la verificación en dos pasos (TOTP). Usa la pantalla de seguridad de la aplicación.",
      );
    }
  }

  private async validateWithGetUser(token: string): Promise<RequestUser> {
    const sb = createAnonSupabaseClient();
    const {
      data: { user },
      error,
    } = await sb.auth.getUser(token);

    if (error || !user) {
      const raw = error?.message?.trim() ?? "";
      if (
        (error && isSupabaseNetworkError(error)) ||
        isSupabaseAuthNetworkMessage(raw)
      ) {
        rethrowSupabaseNetworkError(error ?? new Error(raw), "Validación de sesión");
      }
      const msg = raw.toLowerCase();
      let hint = "Token inválido o expirado.";
      if (msg.includes("expired") || msg.includes("expir")) {
        hint = "Sesión expirada; cierra sesión y vuelve a entrar.";
      } else if (msg.includes("invalid") || msg.includes("jwt")) {
        hint =
          "Sesión inválida; cierra sesión y vuelve a entrar (el token de Supabase pudo caducar).";
      }
      throw new UnauthorizedException(hint);
    }

    return {
      sub: user.id,
      email: typeof user.email === "string" ? user.email : undefined,
    };
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Falta Authorization Bearer");
    }
    const token = header.slice("Bearer ".length).trim();
    const path = httpPath(req);
    const method = (req.method ?? "GET").toUpperCase();

    const cached = getCachedAuthUser(token);
    if (cached) {
      req.accessToken = token;
      req.user = cached;
      return true;
    }

    try {
      const verified = await verifySupabaseAccessToken(token);
      if (verified && "claims" in verified) {
        const user: RequestUser = {
          sub: verified.claims.sub,
          email: verified.claims.email,
        };
        await this.enforceAdminMfaIfNeeded(
          token,
          user,
          verified.claims.aal,
          method,
          path,
        );
        req.accessToken = token;
        req.user = user;
        setCachedAuthUser(token, user);
        return true;
      }

      if (verified === null) {
        throw new UnauthorizedException("Token inválido o expirado.");
      }

      const user = await this.validateWithGetUser(token);
      await this.enforceAdminMfaIfNeeded(token, user, undefined, method, path);
      req.accessToken = token;
      req.user = user;
      setCachedAuthUser(token, user);
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      if (err instanceof ForbiddenException) throw err;
      if (isSupabaseNetworkError(err)) {
        rethrowSupabaseNetworkError(err, "Validación de sesión");
      }
      throw new UnauthorizedException("No se pudo validar la sesión con Supabase.");
    }
  }
}

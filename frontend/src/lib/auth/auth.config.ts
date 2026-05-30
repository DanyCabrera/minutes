import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { ApiError } from "@/lib/api/generated/core/ApiError";
import type { TokenResponseDto } from "@/lib/api/generated/models/TokenResponseDto";
import { getApiClient } from "@/lib/api/get-api-client";
import { humanizeSupabaseAuthError } from "@/lib/supabase-auth-errors";
import { REFRESH_MARGIN_SECONDS, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";

import { toJwtCookiePayload } from "./jwt-cookie-payload";
import {
  refreshTokenResponse,
  resolveAccessToken,
  seedAuthCacheFromLogin,
} from "./resolve-access-token";
import { clearCachedAuth, getCachedAuth, setCachedAuth } from "./server-auth-cache";
import { SESSION_COOKIE_NAME } from "./session-cookie";

/**
 * Si `authorize` lanza, NextAuth (v4) pone `error.message` en la query y con
 * `signIn({ redirect: false })` el cliente recibe ese texto en `result.error`.
 */
async function login(email: string, password: string): Promise<TokenResponseDto> {
  try {
    return await getApiClient().auth.authControllerLogin({ email, password });
  } catch (e) {
    console.error("[auth] login failed", e);
    if (e instanceof ApiError) {
      const raw =
        e.body != null &&
        typeof e.body === "object" &&
        "message" in e.body &&
        typeof (e.body as { message: unknown }).message === "string"
          ? (e.body as { message: string }).message
          : e.message;
      throw new Error(humanizeSupabaseAuthError(raw));
    }
    throw new Error(
      humanizeSupabaseAuthError(e instanceof Error ? e.message : "Error inesperado al iniciar sesión."),
    );
  }
}

async function logout(refreshToken: string): Promise<void> {
  try {
    await getApiClient().auth.authControllerLogout({ refreshToken });
  } catch (e) {
    console.error("[auth] logout failed", e);
  }
}

const isProd = process.env.NODE_ENV === "production";

export const nextAuthOptions: NextAuthOptions = {
  /** Sin esto estable, la cookie JWT puede fallar al descifrar (JWT_SESSION_ERROR). */
  secret: process.env.NEXTAUTH_SECRET,
  /** Evita ruido en consola cuando quedan cookies firmadas con un secret anterior. */
  logger: {
    error(code, metadata) {
      if (code === "JWT_SESSION_ERROR") return;
      console.error(`[next-auth][error][${code}]`, metadata);
    },
  },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const response = await login(credentials.email, credentials.password);
        if (!response.accessToken || !response.refreshToken) return null;
        return {
          id: response.user.id,
          email: response.user.email,
          accessToken: response.accessToken,
          refreshToken: response.refreshToken,
          expiresAt: response.expiresAt,
          role: response.user.role,
        } as unknown as { id: string };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  callbacks: {
    jwt: async ({ token, user }) => {
      const credUser = user as
        | {
            accessToken?: string;
            refreshToken?: string;
            expiresAt?: number;
            email?: string;
            id?: string;
            role?: string;
          }
        | undefined;

      if (credUser?.accessToken && credUser?.refreshToken && credUser.id) {
        seedAuthCacheFromLogin(
          credUser.id,
          credUser.accessToken,
          credUser.refreshToken,
          credUser.expiresAt ?? Math.floor(Date.now() / 1000) + 3600,
        );
        return toJwtCookiePayload(
          {
            sub: credUser.id,
            email: credUser.email,
            role: credUser.role,
            refreshToken: credUser.refreshToken,
            expiresAt: credUser.expiresAt,
            error: undefined,
          },
          token,
        );
      }

      const sub = typeof token.sub === "string" ? token.sub : null;
      const cached = sub ? getCachedAuth(sub) : undefined;

      const refreshToken =
        cached?.refreshToken ??
        (typeof token.refreshToken === "string" ? token.refreshToken : null);
      if (!refreshToken) {
        return token;
      }

      const nowSec = Date.now() / 1000;
      const expiresAt =
        cached?.expiresAt ??
        (typeof token.expiresAt === "number" ? token.expiresAt : nowSec);

      if (nowSec < expiresAt - REFRESH_MARGIN_SECONDS) {
        if (
          sub &&
          cached?.refreshToken &&
          cached.refreshToken !== token.refreshToken
        ) {
          return toJwtCookiePayload(
            {
              sub: sub ?? undefined,
              email: (token.email as string | null | undefined) ?? undefined,
              role: (token as { role?: string }).role,
              refreshToken: cached.refreshToken,
              expiresAt: cached.expiresAt,
              error: undefined,
            },
            token,
          );
        }
        return token;
      }

      const refreshed = await refreshTokenResponse(refreshToken);
      if (!refreshed?.accessToken || !refreshed.refreshToken) {
        return toJwtCookiePayload({ error: "RefreshAccessTokenError" }, token);
      }
      setCachedAuth(refreshed.user.id, {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
        expiresAt: refreshed.expiresAt,
      });
      return toJwtCookiePayload(
        {
          sub: refreshed.user.id,
          email: refreshed.user.email,
          role: refreshed.user.role,
          refreshToken: refreshed.refreshToken,
          expiresAt: refreshed.expiresAt,
          error: undefined,
        },
        token,
      );
    },
    session: async ({ session, token }) => {
      if (token.error === "RefreshAccessTokenError") {
        session.error = "RefreshAccessTokenError";
        session.accessToken = undefined;
        return session;
      }
      session.accessToken = (await resolveAccessToken(token)) ?? undefined;
      session.user = {
        id: (token.sub as string) ?? "",
        email: (token.email as string | undefined) ?? session.user?.email ?? "",
        role: ((token as { role?: string }).role as string) ?? "",
      };
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      const sub = typeof token.sub === "string" ? token.sub : null;
      if (sub) clearCachedAuth(sub);
      const refreshToken = token.refreshToken;
      if (!refreshToken) return;
      await logout(refreshToken);
    },
  },
  pages: { signIn: "/login", error: "/login" },
};

export type CachedAuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

const cache = new Map<string, CachedAuthTokens>();

export function getCachedAuth(sub: string): CachedAuthTokens | undefined {
  return cache.get(sub);
}

export function setCachedAuth(sub: string, tokens: CachedAuthTokens): void {
  cache.set(sub, tokens);
}

export function clearCachedAuth(sub: string): void {
  cache.delete(sub);
}

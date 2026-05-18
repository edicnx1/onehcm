export interface AccessTokenState {
  accessToken: string | null;
  /**
   * Epoch millis. Null when unknown.
   */
  expiresAt: number | null;
}

let state: AccessTokenState = {
  accessToken: null,
  expiresAt: null,
};

export function getAccessToken(): string | null {
  return state.accessToken;
}

export function setAccessToken(accessToken: string, expiresInSeconds?: number) {
  state = {
    accessToken,
    expiresAt:
      typeof expiresInSeconds === 'number'
        ? Date.now() + Math.max(0, expiresInSeconds) * 1000
        : null,
  };
}

export function clearAccessToken() {
  state = { accessToken: null, expiresAt: null };
}

export function getAccessTokenExpiresAt(): number | null {
  return state.expiresAt;
}


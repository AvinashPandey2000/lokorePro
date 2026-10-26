// API session bridge — a deliberate leaf module that imports nothing.
//
// The interceptors need the current token and a way to report "the session is
// gone", but importing the store (or the router) from here recreates the
// api → store → slices → services → api cycle, which under Jest surfaced as
// half-initialised exports. Instead the app wires its own implementations in
// once at startup (`src/core/session/wireApiSession.ts`).

/** Returns the token to send, or null when signed out. */
export type AuthTokenReader = () => string | null | Promise<string | null>;

/** Called once per sign-out triggered by a 401/403 from the server. */
export type UnauthorizedHandler = () => void;

let readToken: AuthTokenReader = () => null;
let handleUnauthorized: UnauthorizedHandler = () => {};

export const configureApiSession = (config: {
  readToken: AuthTokenReader;
  onUnauthorized: UnauthorizedHandler;
}): void => {
  readToken = config.readToken;
  handleUnauthorized = config.onUnauthorized;
};

export const getSessionToken = (): string | null | Promise<string | null> => readToken();

export const notifyUnauthorized = (): void => handleUnauthorized();

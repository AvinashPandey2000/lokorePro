// API session bridge — a deliberate leaf module that imports nothing.
//
// The interceptors need the current token and a way to report "the session is
// gone", but importing the store (or the router) from here recreates the
// api → store → slices → services → api cycle, which under Jest surfaced as
// half-initialised exports. Instead the app wires its own implementations in
// once at startup (`src/features/session/sessionService.ts`).

/** One snapshot prevents pairing a previous account ID with a new bearer token. */
export type ApiSession = Readonly<{ token: string; accountId: string | null; refreshToken?: string | null }>;
export type SessionTokens = Readonly<{ token: string; refreshToken: string }>;
type SessionReader = () => ApiSession | null | Promise<ApiSession | null>;

/** Called once per sign-out triggered by a 401/403 from the server. */
export type UnauthorizedHandler = () => void;

/** Swaps the tokens only if `previousToken` is still the signed-in session. */
export type TokenReplacer = (previousToken: string, next: SessionTokens) => Promise<boolean>;

const rejectReplacement: TokenReplacer = async () => false;

let readSession: SessionReader = () => null;
let replaceTokens: TokenReplacer = rejectReplacement;
let handleUnauthorized: UnauthorizedHandler = () => {};

export const configureApiSession = (config: {
  readSession: SessionReader;
  onUnauthorized: UnauthorizedHandler;
  replaceTokens?: TokenReplacer;
}): void => {
  readSession = config.readSession;
  replaceTokens = config.replaceTokens ?? rejectReplacement;
  handleUnauthorized = config.onUnauthorized;
};

export const getApiSession: SessionReader = () => readSession();

export const replaceApiTokens: TokenReplacer = (previousToken, next) => replaceTokens(previousToken, next);

export const notifyUnauthorized = (): void => handleUnauthorized();

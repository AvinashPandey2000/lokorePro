// Endpoint paths only — the axios instance already carries `baseURL`.
//
// The gateway routes by service prefix, exactly as the loktore-frontend-v2 web
// app builds its URLs:
//
//     <API_BASE_URL>/<service>/<version>/<path>
//     https://gateway.dev.loktore.com/loktore-identity/api/v2/auth/login
//
// Leaving the prefix off is NOT a 404: the gateway answers every unrouted path
// with `200 "connected to gateway"`, so a request to a bare `/auth/login`
// "succeeds" with a body that carries no token and no error.

/** Service prefix the gateway routes on. Identity is the only live pod. */
const IDENTITY = '/loktore-identity/api/v2';

export const ENDPOINTS = {
  LOGIN: `${IDENTITY}/auth/login`,
  VERIFY_OTP: `${IDENTITY}/auth/verify-otp`,
  FORGOT_PASSWORD: `${IDENTITY}/auth/forgot-password`,
  RESET_PASSWORD: `${IDENTITY}/auth/reset-password`,
  REFRESH_TOKEN: `${IDENTITY}/auth/refresh`,
  LOGOUT: `${IDENTITY}/auth/logout`,
  REGISTER: `${IDENTITY}/auth/register`,
  VERIFY_EMAIL: `${IDENTITY}/auth/verify-email`,

  /** The v2 web app reads the signed-in user from `auth/me`, not `/user/me`. */
  MY_PROFILE: `${IDENTITY}/auth/me`,

  CENTER_REGISTER: `${IDENTITY}/centers/register`,
  PROVIDER_REGISTER: `${IDENTITY}/providers/register`,

  // TODO: no counterpart in loktore-frontend-v2 and no pod behind these on the
  // gateway yet. Kept under IDENTITY so they fail loudly (a real 404) rather
  // than silently hitting the gateway's "connected to gateway" catch-all.
  REGISTER_PUSH_TOKEN: `${IDENTITY}/user/fcm-token`,
  CHANGE_PASSWORD: `${IDENTITY}/user/change-password`,
  assignedEmployee: (userId: string) =>
    `${IDENTITY}/user/${encodeURIComponent(userId)}/assigned-employee`,
  userAppointments: (userId: string) =>
    `${IDENTITY}/user/appointments/${encodeURIComponent(userId)}`,
  recentDocuments: (userId: string) =>
    `${IDENTITY}/user/${encodeURIComponent(userId)}/recent-files`,
  signRequests: (documentId: string) =>
    `${IDENTITY}/documents/sign-requests/${encodeURIComponent(documentId)}`,
  publicDocument: (documentId: string) =>
    `${IDENTITY}/documents/public/${encodeURIComponent(documentId)}`,
} as const;

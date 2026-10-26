import { APP_ERROR_MESSAGE_KEYS, toAppError } from './appError';

type Translate = (key: string) => string;

/**
 * Plain-language text for any failure (DESIGN_RULES §6). Only validation errors
 * keep the backend's wording ("Invalid credentials", "Code expired") because
 * that is what the user can act on; everything else maps to our own copy so no
 * status code, endpoint or stack detail reaches the screen.
 */
export const errorMessage = (error: unknown, t: Translate): string => {
  const appError = toAppError(error);
  if (appError.kind === 'validation' && appError.message) {
    return appError.message;
  }
  return t(APP_ERROR_MESSAGE_KEYS[appError.kind]);
};

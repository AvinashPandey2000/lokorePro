import { useCallback, useEffect, useState } from 'react';

/** Seconds a user waits before a verification code can be re-sent. */
export const OTP_RESEND_SECONDS = 30;

/** `m:ss`, e.g. 24 → "0:24". Negative input clamps to "0:00". */
export const formatCountdown = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
};

export interface ResendCountdown {
  remaining: number;
  canResend: boolean;
  restart: () => void;
}

/** One-second countdown that gates the "Resend code" action. */
export function useResendCountdown(seconds: number = OTP_RESEND_SECONDS): ResendCountdown {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const timer = setTimeout(() => setRemaining((current) => Math.max(0, current - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const restart = useCallback(() => setRemaining(seconds), [seconds]);

  return { remaining, canResend: remaining <= 0, restart };
}

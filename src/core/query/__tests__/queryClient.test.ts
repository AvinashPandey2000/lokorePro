import NetInfo from '@react-native-community/netinfo';
import { AppError } from '../../api/appError';
import { wireQueryLifecycle, retryDelay, shouldRetryQuery } from '../queryClient';

const error = (kind: AppError['kind'], retryAfterMs?: number) => new AppError({ kind, message: '', retryAfterMs });

describe('query retry policy', () => {
  it('retries transient failures a bounded number of times', () => {
    expect(shouldRetryQuery(0, error('network'))).toBe(true);
    expect(shouldRetryQuery(1, error('server'))).toBe(true);
    expect(shouldRetryQuery(2, error('server'))).toBe(false);
  });

  it('never retries deterministic client failures', () => {
    (['validation', 'unauthorized', 'forbidden', 'notFound', 'cancelled'] as const).forEach((kind) =>
      expect(shouldRetryQuery(0, error(kind))).toBe(false),
    );
    expect(shouldRetryQuery(0, new Error('plain'))).toBe(false);
  });

  it('backs off exponentially, capped, and respects Retry-After', () => {
    expect(retryDelay(0, error('server'))).toBe(500);
    expect(retryDelay(1, error('server'))).toBe(1000);
    expect(retryDelay(10, error('server'))).toBe(10_000);
    expect(retryDelay(0, error('rateLimited', 3000))).toBe(3000);
  });
});

it('releases the network listener and supports remounting', () => {
  const unsubscribe = jest.fn();
  jest.mocked(NetInfo.addEventListener).mockReturnValueOnce(unsubscribe);
  const cleanup = wireQueryLifecycle();
  wireQueryLifecycle()();
  expect(unsubscribe).not.toHaveBeenCalled();
  cleanup();
  jest.mocked(NetInfo.addEventListener).mockReturnValueOnce(unsubscribe);
  const disposeNext = wireQueryLifecycle();
  cleanup();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  disposeNext();
  expect(unsubscribe).toHaveBeenCalledTimes(2);
});

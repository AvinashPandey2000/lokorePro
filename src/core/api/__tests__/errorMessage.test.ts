import { AppError } from '../appError';
import { errorMessage } from '../errorMessage';

const t = (key: string) => `t:${key}`;

describe('errorMessage', () => {
  it("shows the backend's wording only for validation errors", () => {
    expect(errorMessage(new AppError({ kind: 'validation', message: 'Code expired' }), t)).toBe('Code expired');
  });

  it('maps every other failure to our own copy, never raw details', () => {
    expect(errorMessage(new AppError({ kind: 'server', message: 'NullPointerException at /v2/x' }), t)).toBe('t:errors.server');
    expect(errorMessage({ code: 'ECONNABORTED' }, t)).toBe('t:errors.timeout');
    expect(errorMessage(new Error('boom'), t)).toBe('t:errors.network');
  });
});

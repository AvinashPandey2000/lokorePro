import { logger, redact } from '../logger';
import { redactDeep, redactString, scrubSentryEvent } from '../sentryScrub';

describe('logger.redact', () => {
  it('masks credentials at any depth without dropping siblings', () => {
    expect(redact({ email: 'a@b.c', password: 'x', nested: { otp: '123456', ok: 1 } })).toEqual({
      email: '***',
      password: '***',
      nested: { otp: '***', ok: 1 },
    });
  });

  it('normalises key spelling (access_token, Api-Token)', () => {
    expect(redact({ access_token: 'x', 'Api-Token': 'y' })).toEqual({ access_token: '***', 'Api-Token': '***' });
  });

  it('drops clinical fields, request URLs and native error payloads', () => {
    const error = Object.assign(new Error('https://api.example.org/records/abc'), {
      response: { data: 'private' }, config: { headers: { Authorization: 'secret' } },
    });
    expect(redact(error)).toEqual({ name: 'Error', message: '[url]' });
    expect(redact({ patientId: 'abc', diagnosis: 'private' })).toEqual({ patientId: '***', diagnosis: '***' });
  });

  it('redacts contact details inside arrays and accepts empty values', () => {
    expect(redact([null, undefined, 'person@example.org'])).toEqual([null, undefined, '[redacted]']);
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    logger.warn('test warning');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('survives cycles, dates and errors', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(redact(cyclic)).toEqual({ self: '[Circular]' });
    expect(redact(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
    expect(redact(new Error('boom'))).toMatchObject({ name: 'Error', message: 'boom' });
  });
});

describe('sentry scrubbing', () => {
  it('redacts stringified pairs, emails, long digit runs and bearer tokens', () => {
    expect(redactString('{"email":"amina@example.com","age":30}')).not.toContain('amina@example.com');
    expect(redactString('failed for amina@example.com')).not.toContain('amina@example.com');
    expect(redactString('phone 70123456')).not.toContain('70123456');
    expect(redactString('request failed with 404')).toContain('404');
    expect(redactString('Authorization: Bearer eyJhbGciOi.abc.def')).not.toContain('eyJhbGciOi');
    expect(redactString('render failed in AppointmentList')).toBe('render failed in AppointmentList');
  });

  it('redacts by key at any depth and stops at the depth limit', () => {
    const out = redactDeep({ ok: 'visible', patient: { firstName: 'Amina' } }) as Record<string, unknown>;
    expect(out).toEqual({ ok: 'visible', patient: '[redacted]' });
    let deep: Record<string, unknown> = { value: 'bottom' };
    for (let i = 0; i < 20; i += 1) deep = { nested: deep };
    expect(JSON.stringify(redactDeep(deep))).toContain('[max depth]');
  });

  it('reduces the user to an id and drops request bodies and headers', () => {
    const event = scrubSentryEvent({
      user: { id: 'u-1' },
      request: { url: 'https://api.loktore.com/patients/12345', data: { diagnosis: 'x' }, headers: { Authorization: 'Bearer abc' } },
    });
    expect(event?.user).toEqual({ id: 'u-1' });
    expect(event?.request?.data).toBeUndefined();
    expect(event?.request?.headers).toBeUndefined();
    expect(event?.request).toEqual({});
  });

  it('scrubs breadcrumbs and exception values, and never throws', () => {
    const event = scrubSentryEvent({
      breadcrumbs: [{ message: 'sent to amina@example.com', data: { patientId: 'p-1', screen: 'Home' } }],
      exception: { values: [{ value: 'Invalid dob for amina@x.com' }] },
    });
    expect(event?.breadcrumbs?.[0]?.message).not.toContain('amina@example.com');
    expect(event?.breadcrumbs?.[0]?.data).toEqual({ patientId: '[redacted]', screen: 'Home' });
    expect(event?.exception?.values?.[0]?.value).not.toContain('amina@x.com');
    const hostile = {
      get message(): string {
        throw new Error('boom');
      },
    };
    expect(scrubSentryEvent(hostile)).toBeNull();
  });
});

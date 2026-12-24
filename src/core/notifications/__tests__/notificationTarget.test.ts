import { hrefForTarget } from '../notificationTarget';

describe('hrefForTarget', () => {
  it('maps known screens and id targets', () => {
    expect(hrefForTarget('Invitations')).toBe('/invitations');
    expect(hrefForTarget('AppointmentDetail:a3')).toEqual({ pathname: '/appointment/[id]', params: { id: 'a3' } });
    expect(hrefForTarget('PatientDetail:p1')).toEqual({ pathname: '/patient/[id]', params: { id: 'p1' } });
    expect(hrefForTarget('Prescriptions:p1')).toEqual({ pathname: '/prescriptions', params: { patientId: 'p1' } });
  });

  it('rejects untrusted or malformed targets', () => {
    expect(hrefForTarget(undefined)).toBeNull();
    expect(hrefForTarget(42)).toBeNull();
    expect(hrefForTarget('constructor')).toBeNull();
    expect(hrefForTarget('__proto__')).toBeNull();
    expect(hrefForTarget('Unknown')).toBeNull();
    expect(hrefForTarget('AppointmentDetail:../../etc')).toBeNull();
    expect(hrefForTarget('AppointmentDetail:a3:extra')).toBeNull();
    expect(hrefForTarget('Dashboard:x')).toBeNull();
  });
});

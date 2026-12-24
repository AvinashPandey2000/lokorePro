import { appointmentDayLabel } from '../model';

describe('appointmentDayLabel', () => {
  it('labels each day of the mock week in both locales', () => {
    expect(appointmentDayLabel(0)).toEqual(['Lun 3 août', 'Mon 3 Aug']);
    expect(appointmentDayLabel(1)).toEqual(['Mar 4 août', 'Tue 4 Aug']);
    expect(appointmentDayLabel(6)).toEqual(['Dim 9 août', 'Sun 9 Aug']);
  });
});

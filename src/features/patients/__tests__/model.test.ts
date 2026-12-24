import { PATIENTS } from '@/data/mock/loktore';

import { filterPatients, findPatientByName } from '../model';

describe('patient model', () => {
  it('searches by name', () => {
    expect(filterPatients(PATIENTS, '  NADIA ').map((p) => p.id)).toEqual(['p5']);
    expect(filterPatients(PATIENTS, '')).toHaveLength(PATIENTS.length);
  });

  it('also searches the visit reason when asked to', () => {
    expect(filterPatients(PATIENTS, 'arrhythmia')).toEqual([]);
    expect(filterPatients(PATIENTS, 'arrhythmia', (p) => p.reason[1]).map((p) => p.id)).toEqual(['p2']);
  });

  it('links an appointment to its patient file', () => {
    expect(findPatientByName(PATIENTS, 'Marc Dubois')?.id).toBe('p2');
    expect(findPatientByName(undefined, 'Marc Dubois')).toBeUndefined();
  });
});

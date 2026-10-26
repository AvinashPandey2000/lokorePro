import { PRESCRIPTIONS } from '@/data/mock/loktore';

import { countPrescriptions, filterPrescriptions } from '../model';

describe('prescription model', () => {
  it('filters by status and patient name', () => {
    expect(filterPrescriptions(PRESCRIPTIONS, { filter: 'published', query: '' })).toHaveLength(2);
    expect(filterPrescriptions(PRESCRIPTIONS, { filter: 'all', query: 'marc' }).map((rx) => rx.id)).toEqual(['rx3']);
    expect(filterPrescriptions(PRESCRIPTIONS, { filter: 'draft', query: 'yasmine' })).toEqual([]);
  });

  it('counts per filter', () => {
    expect(countPrescriptions(PRESCRIPTIONS, 'all')).toBe(4);
    expect(countPrescriptions(PRESCRIPTIONS, 'signed')).toBe(1);
  });
});

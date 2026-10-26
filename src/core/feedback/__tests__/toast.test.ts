import type { Toast } from '../toast';
import { clearToasts, dismissToast, showToast, subscribeToToasts } from '../toast';

describe('toast queue', () => {
  let queue: readonly Toast[] = [];
  let unsubscribe: () => void;

  beforeEach(() => {
    clearToasts();
    unsubscribe = subscribeToToasts((next) => {
      queue = next;
    });
  });
  afterEach(() => unsubscribe());

  it('queues rather than stacks, and dismisses by id', () => {
    const first = showToast({ tone: 'success', title: 'Saved' });
    showToast({ tone: 'info', title: 'Other' });
    expect(queue.map((toast) => toast.title)).toEqual(['Saved', 'Other']);
    dismissToast(first);
    expect(queue.map((toast) => toast.title)).toEqual(['Other']);
  });

  it('de-duplicates identical toasts and caps the queue', () => {
    for (let i = 0; i < 3; i += 1) showToast({ tone: 'danger', title: 'Offline' });
    expect(queue).toHaveLength(1);
    for (let i = 0; i < 10; i += 1) showToast({ tone: 'info', title: `t${i}` });
    expect(queue.length).toBeLessThanOrEqual(5);
  });
});

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { readPrescription, writePrescription } from './api/visitPrescription';
import type { Target, PrescriptionInput, VisitPrescription } from './api/visitPrescription';

export function useVisitPrescription(target: Target) {
  const client = useQueryClient();
  const queryKey = ['prescriptions', 'appointment', target.centerId, target.appointmentId];
  const prescription = useQuery({
    queryKey,
    queryFn: ({ signal }) => readPrescription(target, signal),
    staleTime: 0,
  });
  const save = useMutation({
    mutationFn: ({ draft, previous }: { draft: PrescriptionInput; previous: VisitPrescription | null }) =>
      writePrescription(target, draft, previous),
    retry: false,
    gcTime: 0,
    onMutate: () => client.getQueryCache().find({ queryKey }),
    onSettled: async (data, _error, _input, entry) => {
      if (!entry || entry !== client.getQueryCache().find({ queryKey })) return;
      if (data) client.setQueryData(queryKey, data);
      await client.invalidateQueries({ queryKey });
    },
  });
  return { prescription, save };
}

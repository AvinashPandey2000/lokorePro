import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addAvailability, getScheduleBlocks, getScheduleSites, scheduleKeys } from './api/scheduleService';

export const useScheduleSites = () => useQuery({ queryKey: scheduleKeys.sites(), queryFn: getScheduleSites });

export const useScheduleBlocks = (siteKey: string | undefined) =>
  useQuery({
    queryKey: scheduleKeys.blocks(siteKey ?? ''),
    queryFn: () => getScheduleBlocks(siteKey ?? ''),
    enabled: !!siteKey,
  });

export const useAddAvailability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAvailability,
    onSuccess: (_data, input) => queryClient.invalidateQueries({ queryKey: scheduleKeys.blocks(input.siteKey) }),
  });
};

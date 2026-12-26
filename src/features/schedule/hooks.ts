import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts } from '@/utils/dateTime';
import { addAvailability, getScheduleBlocks, getScheduleSites, scheduleKeys } from './api/scheduleService';

export const useScheduleSites = () => useQuery({ queryKey: scheduleKeys.sites(), queryFn: getScheduleSites });

export const useScheduleBlocks = (siteKey: string | undefined, dates: Date[]) => {
  const days = dates.map(date => birthDateValue(calendarParts(date)));
  return useQuery({
    queryKey: [...scheduleKeys.blocks(siteKey ?? ''), days[0]],
    queryFn: () => getScheduleBlocks(siteKey ?? '', days),
    enabled: !!siteKey,
  });
};

export const useAddAvailability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addAvailability,
    onSuccess: (_data, input) => queryClient.invalidateQueries({ queryKey: scheduleKeys.blocks(input.siteKey) }),
  });
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { applySetting, getSettings, settingsKeys, updateSetting } from './api/settingsService';
import type { ProviderSettings } from './api/settingsService';

export const useSettings = () => useQuery({ queryKey: settingsKeys.detail(), queryFn: getSettings });

/** Switches respond instantly; a failed save flips back. */
export const useUpdateSetting = () => {
  const queryClient = useQueryClient();
  const key = settingsKeys.detail();
  return useMutation({
    mutationFn: updateSetting,
    onMutate: async ({ kind, key: settingKey, on }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ProviderSettings>(key);
      if (previous) queryClient.setQueryData(key, applySetting(previous, kind, settingKey, on));
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
  });
};

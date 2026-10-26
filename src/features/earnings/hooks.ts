import { useQuery } from '@tanstack/react-query';

import { earningsKeys, getEarnings } from './api/earningsService';

export const useEarnings = () => useQuery({ queryKey: earningsKeys.summary(), queryFn: getEarnings });

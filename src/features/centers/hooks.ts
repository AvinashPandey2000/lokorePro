import { useQuery } from '@tanstack/react-query';

import { centerKeys, getCenters } from './api/centersService';

export const useCenters = () => useQuery({ queryKey: centerKeys.list(), queryFn: getCenters });

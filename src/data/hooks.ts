import { useQuery } from '@tanstack/react-query';

import { contentPackQueryKey } from '@/data/queryKeys';
import { useContentStore } from '@/content/store';

export function useContentPack() {
  return useQuery({
    queryKey: contentPackQueryKey,
    queryFn: () => useContentStore.getState().pack,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

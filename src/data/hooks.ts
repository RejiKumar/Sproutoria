import { useQuery } from '@tanstack/react-query';

import { bundledContentProvider } from '@/data/providers/BundledContentProvider';

export function useContentPack() {
  return useQuery({
    queryKey: ['content-pack'],
    queryFn: () => bundledContentProvider.getContentPack(),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

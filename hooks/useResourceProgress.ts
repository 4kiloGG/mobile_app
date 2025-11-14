import { useEffect, useState, useCallback } from 'react';
import { ResourceProgressStore } from '@/utils/ResourceProgress';

export function useResourceProgress(resourceId: string) {
  const [completed, setCompleted] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    ResourceProgressStore.get(resourceId).then((v) => {
      if (mounted) setCompleted(v);
    });
    const unsub = ResourceProgressStore.subscribe(async () => {
      const v = await ResourceProgressStore.get(resourceId);
      setCompleted(v);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, [resourceId]);

  const toggle = useCallback(async () => {
    const v = await ResourceProgressStore.toggle(resourceId);
    setCompleted(v);
  }, [resourceId]);

  const set = useCallback(async (value: boolean) => {
    await ResourceProgressStore.set(resourceId, value);
    setCompleted(value);
  }, [resourceId]);

  return { completed, toggle, set } as const;
}

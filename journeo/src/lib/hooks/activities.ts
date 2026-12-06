import { useCallback, useEffect, useState } from 'react';

import { fetchWithAuth } from '../auth';

export type ActivitiesStatus = 'idle' | 'loading' | 'ready' | 'error';

export function useActivities({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const hasCoords = Boolean(latitude || longitude);
  const [status, setStatus] = useState<ActivitiesStatus>(
    hasCoords ? 'loading' : 'idle',
  );
  const [activities, setActivities] = useState<any[]>([]);

  const load = useCallback(async () => {
    if (!hasCoords) {
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const res = await fetchWithAuth(
        `/api/activities?lat=${latitude}&lng=${longitude}`,
      );
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setActivities(data.data ?? []);
      setStatus('ready');
    } catch {
      setActivities([]);
      setStatus('error');
    }
  }, [hasCoords, latitude, longitude]);

  useEffect(() => {
    load();
  }, [load]);

  return { activities, status, loading: status === 'loading', retry: load };
}

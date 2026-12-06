import { cookies } from 'next/headers';

import ExploreClient from '@/components/explore/explore-client';
import { fetchWithAuth } from '@/lib/auth';

async function getExploreTrips(): Promise<{ trips: any[]; failed: boolean }> {
  const cookieStore = cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  const headers: HeadersInit = {};
  if (accessToken) headers.cookie = `access_token=${accessToken}`;

  try {
    const res = await fetchWithAuth('/api/explore/trips', {
      headers,
      cache: 'no-cache',
    });
    if (!res.ok) return { trips: [], failed: true };
    const { data } = await res.json();
    return { trips: data ?? [], failed: false };
  } catch {
    return { trips: [], failed: true };
  }
}

export default async function Explore() {
  const { trips, failed } = await getExploreTrips();

  return <ExploreClient trips={trips} failed={failed} />;
}

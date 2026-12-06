import { Plus } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { StateMessage } from '@/components/common/state-message';
import TripCard from '@/components/trips/trip-card';
import { Button } from '@/components/ui/button';
import { fetchWithAuth } from '@/lib/auth';

async function getTrips(): Promise<{ trips: any[]; failed: boolean }> {
  const headers: HeadersInit = {};

  const cookieStore = cookies();
  const accessToken = cookieStore.get('access_token')?.value;
  if (accessToken) {
    headers.cookie = `access_token=${accessToken}`;
  }

  let res: Response;
  try {
    res = await fetchWithAuth('/api/my-trips', { headers });
  } catch {
    return { trips: [], failed: true };
  }

  // Signed out or session expired: back to the sign-in page.
  if (res.status === 400 || res.status === 401 || res.status === 307) {
    redirect('/login');
  }
  if (!res.ok) return { trips: [], failed: true };

  try {
    const { data } = await res.json();
    return { trips: data ?? [], failed: false };
  } catch {
    return { trips: [], failed: true };
  }
}

function NewTripButton({ label = 'New trip' }: { label?: string }) {
  return (
    <Button asChild>
      <Link href="/create-trip">
        <Plus className="mr-1 size-4" />
        {label}
      </Link>
    </Button>
  );
}

export default async function Trips() {
  const { trips, failed } = await getTrips();

  let content;
  if (failed) {
    content = (
      <StateMessage
        variant="error"
        title="We couldn't load your trips"
        description="Something went wrong on our side. Refresh the page to try again."
        action={
          <Button asChild variant="outline">
            <Link href="/trips">Refresh</Link>
          </Button>
        }
      />
    );
  } else if (trips.length === 0) {
    content = (
      <StateMessage
        title="Nothing to see here yet"
        description="Trips you plan will show up here. Pick a destination and build your first itinerary day by day."
        action={<NewTripButton label="Plan your first trip" />}
      />
    );
  } else {
    content = (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {trips.map((trip) => (
          <TripCard
            key={trip.trip_id}
            trip_id={trip.trip_id}
            title={trip.title}
            cover_image_url={trip.cover_image_url}
            start_date={new Date(trip.start_date)}
            total_days={trip.total_days}
            ispublic={!!trip.is_public}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="container space-y-4 pb-12">
      <div className="flex flex-col items-center justify-center space-y-2 pt-4">
        <h1 className="text-2xl font-semibold">My Trips</h1>
        <div className="text-center text-muted-foreground">
          Every trip you have planned, shared or kept private
        </div>
        {!failed && trips.length > 0 && (
          <div className="pt-4">
            <NewTripButton />
          </div>
        )}
      </div>
      <div className="pt-4">{content}</div>
    </div>
  );
}

'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { SafeImage } from '@/components/common/safe-image';
import { Bone } from '@/components/common/skeletons';
import { StateMessage } from '@/components/common/state-message';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchWithAuth } from '@/lib/auth';
import { formatPrice } from '@/lib/utils';

interface SuggestedProps {
  tripId?: number;
  currentTripId?: number;
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: any[] };

export const SuggestedTrips: React.FC<SuggestedProps> = ({
  tripId,
  currentTripId,
}) => {
  const id = tripId || currentTripId;
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    if (!id) return;
    setState({ status: 'loading' });
    try {
      const res = await fetchWithAuth(`/api/explore/suggested?id=${id}`);
      if (!res.ok) throw new Error(String(res.status));
      const response = await res.json();
      setState({ status: 'ready', data: response.data ?? [] });
    } catch {
      setState({ status: 'error' });
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  let body;
  if (state.status === 'loading') {
    body = (
      <div
        role="status"
        aria-label="Loading suggestions"
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-3">
            <Bone className="h-40" />
            <Bone className="h-5 w-3/4" />
            <Bone className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    );
  } else if (state.status === 'error') {
    body = (
      <StateMessage
        size="sm"
        variant="error"
        title="Suggestions didn't load"
        action={
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        }
      />
    );
  } else if (state.data.length === 0) {
    body = (
      <StateMessage
        size="sm"
        title="No similar trips yet"
        description="We match trips of a similar length and budget. Check back as more travellers share theirs."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link href="/explore">Browse all trips</Link>
          </Button>
        }
      />
    );
  } else {
    body = (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {state.data.map((trip: any) => (
          <Card
            key={trip.trip_id}
            className="group overflow-hidden transition-all duration-300 hover:shadow-lg"
          >
            <div className="relative h-40 w-full overflow-hidden bg-muted">
              <SafeImage
                src={trip.cover_image_url ?? ''}
                alt={trip.title}
                width={1000}
                height={1000}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
            </div>

            <CardHeader className="pb-3">
              <CardTitle className="line-clamp-2 text-lg">
                {trip.title}
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {trip.destination}
              </p>
            </CardHeader>

            <CardContent className="space-y-4 pb-4">
              <div className="flex items-center justify-between rounded bg-secondary/30 px-3 py-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Duration
                </span>
                <span className="text-sm font-bold text-foreground">
                  {trip.total_days} days
                </span>
              </div>

              <div className="flex items-center justify-between rounded bg-primary/10 px-3 py-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Estimated entry costs
                </span>
                <span className="text-sm font-bold text-primary">
                  {formatPrice(trip.budget_estimate)}
                </span>
              </div>

              <Button asChild className="group/btn w-full gap-2">
                <Link
                  href={`/explore/${trip.trip_id}?u=${encodeURIComponent(trip.username)}`}
                >
                  View Trip
                  <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Suggested Trips</h2>
        <p className="mt-1 text-muted-foreground">
          Discover other amazing trips you might like
        </p>
      </div>
      {body}
    </div>
  );
};

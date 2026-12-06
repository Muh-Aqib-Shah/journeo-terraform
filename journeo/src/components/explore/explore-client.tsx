'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { StateMessage } from '@/components/common/state-message';
import { Button } from '@/components/ui/button';

import TripCard from './explore-card';
import SearchBar from './search-bar';

export default function ExploreClient({
  trips,
  failed = false,
}: {
  trips: any[];
  failed?: boolean;
}) {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [duration, setDuration] = useState<number | null>(null);
  // Bumped to remount the search bar, which clears its inputs.
  const [resetKey, setResetKey] = useState(0);

  const filteredTrips = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    return trips.filter((trip) => {
      const haystack = [trip.title, trip.description, trip.destination]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const matchesText = !needle || haystack.includes(needle);
      const matchesDuration = duration === null || trip.total_days >= duration;
      return matchesText && matchesDuration;
    });
  }, [trips, searchText, duration]);

  const clearFilters = () => {
    setSearchText('');
    setDuration(null);
    setResetKey((k) => k + 1);
  };

  const createButton = (
    <Button asChild>
      <Link href="/create-trip">
        <Plus className="mr-1 size-4" />
        Create a trip
      </Link>
    </Button>
  );

  let content;
  if (failed) {
    content = (
      <StateMessage
        variant="error"
        title="We couldn't load trips"
        description="Something went wrong on our side. Give it another go in a moment."
        action={<Button onClick={() => router.refresh()}>Try again</Button>}
      />
    );
  } else if (trips.length === 0) {
    content = (
      <StateMessage
        title="No trips shared yet"
        description="Be the first to plan a trip and share it with other travellers."
        action={createButton}
      />
    );
  } else if (filteredTrips.length === 0) {
    content = (
      <StateMessage
        variant="not-found"
        title="No trips match your search"
        description={
          searchText.trim()
            ? `Nothing found for "${searchText.trim()}". Try another city or a shorter trip length.`
            : 'Try a shorter trip length.'
        }
        action={
          <Button variant="outline" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredTrips.map((trip) => (
          <div key={trip.trip_id}>
            <TripCard {...trip} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="container space-y-4 pb-12">
      <div className="flex flex-col items-center justify-center space-y-2 pt-4">
        <h1 className="text-2xl font-semibold">Explore Trips</h1>
        <div className="text-center text-muted-foreground">
          Find trips created by other users and get inspired for your next
          vacation
        </div>

        <div className="flex flex-col items-center gap-3 py-6 lg:flex-row">
          <SearchBar
            key={resetKey}
            onSearchChange={(value) => setSearchText(value)}
            onDurationChange={(value) =>
              setDuration(value && value !== 'any' ? Number(value) : null)
            }
          />
          {createButton}
        </div>
      </div>

      {content}
    </div>
  );
}

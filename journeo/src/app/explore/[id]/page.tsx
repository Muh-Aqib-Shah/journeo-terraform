'use client';

import { CircleChevronLeft, CircleChevronRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { SafeImage } from '@/components/common/safe-image';
import { TripDetailSkeleton } from '@/components/common/skeletons';
import { StateMessage } from '@/components/common/state-message';
import ItineraryCard from '@/components/explore/trip-details/itinerary-card';
import { Reviews } from '@/components/explore/trip-details/review-section';
import { SuggestedTrips } from '@/components/explore/trip-details/suggested-trips';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { fetchWithAuth } from '@/lib/auth';
import type { ActivityType } from '@/lib/types/create-trip';

type Coords = { latitude: number; longitude: number };

interface ActivityWithCover extends ActivityType {
  picture: string;
}

type Iteinary = {
  day: number;
  date: Date;
  activities: ActivityWithCover[];
};

interface FetchIteinaryTypes {
  id: number;
  budget_estimate: string;
  destination: string;
  cover_img: string;
  name: string;
  total_days: number;
  iteinary: Iteinary[];
}

type Status = 'loading' | 'ready' | 'not-found' | 'error';

function TripMapFallback() {
  return (
    <div className="flex h-[400px] items-center justify-center">
      <Spinner className="size-7" />
    </div>
  );
}

export default function TripDetailsPage() {
  const { id } = useParams();

  const searchParams = useSearchParams();
  const username = searchParams.get('u');

  const [activeItinerary, setActiveItinerary] = useState<number>(0);
  const [activeActivity, setActiveActivity] = useState<number>(0);
  const [iteinary, setItenary] = useState<FetchIteinaryTypes | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  const TripMap = useMemo(
    () =>
      dynamic(() => import('@/components/explore/trip-details/trip-map'), {
        loading: TripMapFallback,
        ssr: false,
      }),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setStatus('loading');
      try {
        const res = await fetchWithAuth(
          `/api/explore/iteinaries/?id=${Number(id)}&username=${encodeURIComponent(username ?? 'null')}`,
        );
        const response = await res.json();
        if (cancelled) return;
        if (response.success) {
          setItenary(response.data);
          setStatus('ready');
        } else {
          setStatus(res.status === 404 ? 'not-found' : 'error');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id, username, attempt]);

  const days = iteinary?.iteinary ?? [];
  const day = days[activeItinerary];
  const activity = day?.activities[activeActivity];
  const mapLocation: Coords | null = activity?.geoCode ?? null;

  if (status === 'loading') return <TripDetailSkeleton />;

  if (status === 'not-found')
    return (
      <div className="flex grow items-center justify-center">
        <StateMessage
          variant="not-found"
          title="We couldn't find this trip"
          description="It may have been deleted, or the link is wrong."
          action={
            <Button asChild>
              <Link href="/explore">Back to Explore</Link>
            </Button>
          }
        />
      </div>
    );

  if (status === 'error' || !iteinary)
    return (
      <div className="flex grow items-center justify-center">
        <StateMessage
          variant="error"
          title="We couldn't load this trip"
          description="Something went wrong on our side. Give it another go."
          action={
            <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
          }
        />
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 pb-3 text-center">
          <h1 className="text-3xl font-bold text-foreground">
            {iteinary.name}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {iteinary.total_days} days • {iteinary.destination} •{' '}
            {username ? `Created by ${username}` : 'Your trip'}
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="relative mb-16 h-64 w-full overflow-hidden rounded-xl bg-muted md:h-80 lg:h-96">
          <SafeImage
            src={iteinary.cover_img ?? ''}
            alt={iteinary.name}
            fill
            className="object-cover"
          />
        </div>

        {days.length > 0 && (
          <div className="my-5 flex justify-between border-black p-5">
            <CircleChevronLeft
              size={30}
              aria-label="Previous day"
              className={`${activeItinerary === 0 ? 'cursor-auto opacity-20' : 'cursor-pointer'}`}
              onClick={() => {
                setActiveItinerary((prev) => Math.max(prev - 1, 0));
                setActiveActivity(0);
              }}
            />

            <div className="text-2xl">Day {day?.day}</div>

            <CircleChevronRight
              size={30}
              aria-label="Next day"
              className={`${activeItinerary === days.length - 1 ? 'cursor-auto opacity-20' : 'cursor-pointer'} `}
              onClick={() => {
                setActiveItinerary((prev) =>
                  Math.min(prev + 1, days.length - 1),
                );
                setActiveActivity(0);
              }}
            />
          </div>
        )}

        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="space-y-4">
              {day && day.activities.length > 0 ? (
                day.activities.map((act, index) => (
                  <ItineraryCard
                    key={act.name}
                    activity={act}
                    index={index + 1}
                    destination={iteinary.destination}
                    isActive={activeActivity === index}
                    onSelect={() => setActiveActivity(index)}
                  />
                ))
              ) : (
                <StateMessage
                  size="sm"
                  title="A free day"
                  description="Nothing is planned for this day yet."
                />
              )}
            </div>

            <div className="mt-16">
              <Reviews trip_id={iteinary.id} />
            </div>

            <div className="mt-16">
              <SuggestedTrips tripId={Number(id)} />
            </div>
          </div>

          <div className="sticky top-24 hidden h-[2em] lg:block">
            {mapLocation && (
              <TripMap
                posix={[mapLocation.latitude, mapLocation.longitude]}
                label={activity?.name}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

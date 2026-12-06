'use client';

import { useState } from 'react';

import { StateMessage } from '@/components/common/state-message';
import { Button } from '@/components/ui/button';
import { useActivities } from '@/lib/hooks/activities';
import type { ActivityType, Coordinates } from '@/lib/types/create-trip';

import { ActivityCard } from './activity-card';

export function ActivitiesList({
  coords,
  time,
  selectAct,
}: {
  coords: Coordinates | null;
  time: Date;
  selectAct: (time: Date, activity: ActivityType) => void;
}) {
  const { activities, status, retry } = useActivities(
    coords ?? { longitude: 0, latitude: 0 },
  );

  const [selected, setSelected] = useState<ActivityType | null>(null);

  if (status === 'idle')
    return (
      <StateMessage
        size="sm"
        variant="not-found"
        title="Pick a destination first"
        description="Go back a step and choose your destination from the suggestions list, then we can find places nearby."
      />
    );
  if (status === 'loading')
    return (
      <StateMessage
        size="sm"
        variant="loading"
        title="Finding places nearby…"
        description="Landmarks, museums and parks within 10 km."
      />
    );
  if (status === 'error')
    return (
      <StateMessage
        size="sm"
        variant="error"
        title="Couldn't load places"
        description="The places service didn't answer. This is usually brief."
        action={
          <Button size="sm" variant="outline" onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  if (!activities.length)
    return (
      <StateMessage
        size="sm"
        title="No places found nearby"
        description="We couldn't find landmarks around this destination. Try a bigger city close by."
      />
    );

  return (
    <div className="relative flex h-[80vh] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto pb-14">
        {activities.map((act) => (
          <ActivityCard
            act={act}
            key={act.id ?? act.name}
            selected={selected}
            setSelected={setSelected}
          />
        ))}
      </div>

      {selected && (
        <Button
          variant="default"
          className="absolute bottom-0 right-[10%]"
          onClick={() => selectAct(time, selected)}
        >
          Add
        </Button>
      )}
    </div>
  );
}

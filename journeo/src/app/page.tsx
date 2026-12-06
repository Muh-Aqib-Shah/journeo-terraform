import { IconCalendarEvent, IconMapPin, IconWorld } from '@tabler/icons-react';
import Link from 'next/link';

import { HeroIllustration } from '@/components/common/illustrations';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    icon: IconMapPin,
    title: 'Pick a destination',
    text: 'Search any city and get landmarks, museums and parks nearby, with photos.',
  },
  {
    icon: IconCalendarEvent,
    title: 'Plan each day',
    text: 'Drop places into a day-by-day itinerary with an estimated budget.',
  },
  {
    icon: IconWorld,
    title: 'Share and explore',
    text: 'Publish your trip, or borrow ideas from other travellers.',
  },
];

export default function Home() {
  return (
    <div className="container flex grow flex-col justify-center py-10 lg:py-14">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Plan · Share · Explore
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            Effortless travel companion
          </h1>
          <p className="mx-auto mt-6 max-w-xl leading-8 text-muted-foreground sm:text-lg lg:mx-0">
            Save time, skip the stress and set off with confidence. Plan every
            day of your trip in one place, then share it so others can travel it
            too.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Button size="lg" asChild>
              <Link href="/create-trip">Start Planning Your Adventure</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/explore">Explore trips</Link>
            </Button>
          </div>
        </div>
        <HeroIllustration className="mx-auto w-full max-w-xl text-foreground" />
      </div>

      <ol className="mt-14 grid gap-8 border-t pt-10 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-foreground">
              <Icon className="size-5" stroke={1.6} />
            </span>
            <div>
              <p className="font-semibold">
                <span className="mr-1 text-muted-foreground">{i + 1}.</span>
                {title}
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

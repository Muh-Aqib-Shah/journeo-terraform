'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { addDays } from 'date-fns';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Control, UseFormTrigger, UseFormWatch } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { TripPlannerIllustration } from '@/components/common/illustrations';
import { startNavProgress } from '@/components/common/nav-progress';
import { fetchWithAuth } from '@/lib/auth';
import { CreateTripSchema } from '@/lib/schema/create-trip';
import type { Coordinates, CreateTripType } from '@/lib/types/create-trip';
import { cn } from '@/lib/utils';

import { Form } from '../ui/form';
import DestinationDetails from './destination-details';
import IteinaryDetails from './iteinary-details';

const STEPS = [
  {
    title: 'Destination',
    text: 'Name your trip and choose where you are going.',
  },
  {
    title: 'Dates and itinerary',
    text: 'Pick your dates, then add places to each day.',
  },
];

function StepList({ step }: { step: number }) {
  return (
    <ol className="space-y-4">
      {STEPS.map(({ title, text }, i) => {
        const n = i + 1;
        const done = n < step;
        const current = n === step;
        return (
          <li
            key={title}
            className="flex items-start gap-3"
            aria-current={current ? 'step' : undefined}
          >
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors duration-300',
                current && 'border-foreground bg-foreground text-background',
                done && 'border-foreground text-foreground',
                !current &&
                  !done &&
                  'border-muted-foreground/40 text-muted-foreground',
              )}
            >
              {done ? <Check className="size-4" /> : n}
            </span>
            <div className="pt-1">
              <p
                className={cn(
                  'font-semibold leading-none',
                  !current && !done && 'text-muted-foreground',
                )}
              >
                {title}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function MountFormPage({
  step,
  stepfn,
  control,
  watch,
  trigger,
  btnState,
  coords,
  setCoords,
}: {
  step: number;
  stepfn: (num: number) => void;
  control: Control<CreateTripType>;
  trigger: UseFormTrigger<CreateTripType>;
  watch: UseFormWatch<CreateTripType>;
  btnState: boolean;
  coords: Coordinates | null;
  setCoords: any;
}): ReactNode {
  switch (step) {
    case 1:
      return (
        <DestinationDetails
          stepfn={stepfn}
          control={control}
          trigger={trigger}
          watch={watch}
          setCoords={setCoords}
        />
      );
    case 2:
      return (
        <IteinaryDetails
          stepfn={stepfn}
          control={control}
          watch={watch}
          btnState={btnState}
          coords={coords}
        />
      );
    default:
      stepfn(1);
  }
}

export default function TripForm() {
  const [formStep, setFormStep] = useState<number>(1);
  const [disableBtn, setDisableBtn] = useState<boolean>(false);
  const [latNlong, setLatNlong] = useState<null | Coordinates>(null);

  const router = useRouter();

  const form = useForm<CreateTripType>({
    defaultValues: {
      destination: '',
      duration: { from: new Date(), to: addDays(new Date(), 1) },
      visibility: true,
      name: '',
      iteinary: [],
    },
    resolver: zodResolver(CreateTripSchema),
  });

  const { control, watch, handleSubmit, trigger } = form;

  const onSubmit = async (values: CreateTripType) => {
    setDisableBtn(true);
    try {
      const data = await fetchWithAuth('/api/create-trip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      const responseText = await data.text();
      let response;
      try {
        response = JSON.parse(responseText);
      } catch (parseError) {
        toast.error('Server returned invalid response', {
          className: '!text-red-700',
        });
        setDisableBtn(false);
        return;
      }

      if (response.error) {
        toast.error(response.error, { className: '!text-red-700' });
      } else if (response.success === false) {
        toast.error(response.error || 'Failed to create trip', {
          className: '!text-red-700',
        });
      } else if (response.message?.includes('not logged')) {
        toast.warning('Uh oh! You are not logged in!', {
          className: '!text-yellow-700',
        });
      } else if (response.success === true) {
        toast.success('Trip created successfully!', {
          className: '!text-green-700',
        });
        startNavProgress();
        router.push('/trips');
        router.refresh();
        return;
      } else {
        toast.success('Trip created successfully!', {
          className: '!text-green-700',
        });
      }
    } catch (error) {
      toast.error(
        `Failed to submit form: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { className: '!text-red-700' },
      );
    }
    setDisableBtn(false);
  };

  return (
    <div className="container grid grow items-start gap-10 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-12">
      <aside className="lg:sticky lg:top-24">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
          New trip · Step {formStep} of {STEPS.length}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Plan your next adventure
        </h1>
        <p className="mt-3 hidden max-w-md text-muted-foreground lg:block">
          Tell us where you are headed and we will suggest landmarks, museums
          and parks nearby. Drop them into each day and Journeo keeps the budget
          for you.
        </p>
        <TripPlannerIllustration className="my-8 hidden w-full max-w-md text-foreground lg:block" />
        <div className="mt-6 hidden lg:mt-0 lg:block">
          <StepList step={formStep} />
        </div>
        <div className="mt-4 flex gap-2 lg:hidden" aria-hidden>
          {STEPS.map(({ title }, i) => (
            <span
              key={title}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                i < formStep ? 'bg-foreground' : 'bg-muted',
              )}
            />
          ))}
        </div>
      </aside>

      <div
        key={formStep}
        className="rounded-2xl border bg-card p-5 shadow-sm duration-300 animate-in fade-in-0 slide-in-from-bottom-2 sm:p-8"
      >
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-5">
              <MountFormPage
                step={formStep}
                stepfn={setFormStep}
                control={control}
                watch={watch}
                trigger={trigger}
                btnState={disableBtn}
                coords={latNlong}
                setCoords={setLatNlong}
              />
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}

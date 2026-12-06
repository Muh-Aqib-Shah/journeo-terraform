'use client';

import Link from 'next/link';

import { StateMessage } from '@/components/common/state-message';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="flex grow items-center justify-center">
      <StateMessage
        variant="error"
        title="Something went wrong"
        description="We hit some turbulence loading this page. Try again, or head back home."
        action={
          <>
            <Button onClick={reset}>Try again</Button>
            <Button variant="outline" asChild>
              <Link href="/">Go home</Link>
            </Button>
          </>
        }
      />
    </div>
  );
}

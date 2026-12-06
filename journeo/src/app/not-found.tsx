import Link from 'next/link';

import { StateMessage } from '@/components/common/state-message';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex grow items-center justify-center">
      <StateMessage
        variant="not-found"
        title="This page took a wrong turn"
        description="The page you are looking for does not exist or has moved."
        action={
          <>
            <Button asChild>
              <Link href="/explore">Explore trips</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Go home</Link>
            </Button>
          </>
        }
      />
    </div>
  );
}

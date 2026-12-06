'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { fetchWithAuth } from '@/lib/auth';

async function deleteTrip(tripId: number) {
  try {
    const res = await fetchWithAuth('/api/my-trips/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tripId }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function DeleteTripButton({ tripId }: { tripId: number }) {
  const [deleting, setDeleting] = useState(false);

  return (
    <Button
      className="bg-red-500"
      disabled={deleting}
      onClick={async () => {
        setDeleting(true);
        if (await deleteTrip(tripId)) {
          window.location.reload();
          return;
        }
        toast.error("Couldn't delete the trip. Please try again.", {
          className: '!text-red-700',
        });
        setDeleting(false);
      }}
    >
      {deleting && <Spinner className="mr-2" />}
      {deleting ? 'Deleting…' : 'Delete'}
    </Button>
  );
}

'use client';

import { IconLogout } from '@tabler/icons-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { startNavProgress } from '@/components/common/nav-progress';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface LogoutButtonProps {
  variant: 'MOBILE' | 'SCREEN';
}
export const LogoutButton: React.FC<LogoutButtonProps> = ({ variant }) => {
  const [pending, setPending] = useState(false);

  const handleLogout = async () => {
    if (pending) return;
    setPending(true);
    startNavProgress();
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(String(res.status));
      // A full page load, not a client-side push: the header is rendered on
      // the server from the cookies, and a client navigation keeps the old
      // header (still showing the avatar) until something forces a refresh.
      window.location.assign('/');
    } catch {
      setPending(false);
      toast.error("We couldn't sign you out. Please try again.");
    }
  };

  return (
    <Button
      variant="ghost"
      onClick={handleLogout}
      disabled={pending}
      className={`${variant === 'MOBILE' ? '' : 'px-0'}  flex w-auto items-start justify-start`}
    >
      {pending ? (
        <Spinner className="mr-2 size-5" />
      ) : (
        <IconLogout className="mr-2 size-5 stroke-1 text-gray-500" />
      )}
      <span className={`${variant === 'MOBILE' ? 'hidden' : 'block'}`}>
        {pending ? 'Signing out…' : 'Logout'}
      </span>
    </Button>
  );
};

'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { Button } from '@/components/ui/button';
import type { User } from '@/lib/types/user';

import MobileNav from './mobile-nav';
import UserNav from './user-nav';

type ErrProps = {
  success: boolean;
  error: string;
};

const isUser = (user: User | ErrProps): user is User => {
  return !!user && 'user_id' in user;
};

const Header = ({ user }: { user: User | ErrProps }) => {
  const isLoggedIn = isUser(user);

  return (
    <header className="container flex h-14 items-center sm:h-16">
      <div className="grow">
        <Link href="/" className="text-2xl font-bold text-primary">
          Journeo.
        </Link>
      </div>
      <div className="hidden items-center gap-x-4 sm:flex">
        <Link href="/explore">
          <Button variant="link">Explore</Button>
        </Link>

        {isLoggedIn ? (
          <>
            <Link href="/trips">
              <Button variant="link">My trips</Button>
            </Link>
            <Button size="sm" asChild>
              <Link href="/create-trip">
                <Plus className="mr-1 size-4" />
                Create trip
              </Link>
            </Button>
            <UserNav user={user} isLoggedIn={isLoggedIn} />
          </>
        ) : (
          <>
            <Button size="sm" asChild>
              <Link href="/login">Get started</Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="items-center gap-x-1"
              asChild
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </>
        )}
      </div>
      {isLoggedIn && <MobileNav isLoggedIn={isLoggedIn} user={user} />}
    </header>
  );
};

export default Header;

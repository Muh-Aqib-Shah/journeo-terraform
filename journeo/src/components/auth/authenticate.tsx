/* eslint-disable */

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Resolver } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { TravelDocsIllustration } from '@/components/common/illustrations';
import { startNavProgress } from '@/components/common/nav-progress';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { fetchWithAuth } from '@/lib/auth';
import { SigninSchema, SignupSchema } from '@/lib/schema/auth';
import type { SignupType } from '@/lib/types/auth';
import { cn } from '@/lib/utils';

interface LoginProps {
  access_token: string | undefined;
}

const PERKS = [
  'Plan every day of a trip in one place',
  'Keep trips private or share them publicly',
  'Like and comment on other travellers’ plans',
];

const fieldIcon =
  'pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground';

export const LoginForm: React.FC<LoginProps> = () => {
  const [isLogin, setisLogin] = useState<boolean>(true);
  const [disableBtn, setDisableBtn] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState(false);
  const loginMode = useRef(true);

  // Signing in only needs an email and a password; the password rules apply
  // when an account is created.
  const resolver: Resolver<SignupType> = (values, context, options) =>
    zodResolver(loginMode.current ? SigninSchema : SignupSchema)(
      values,
      context,
      options as any,
    ) as any;

  const form = useForm<SignupType>({ resolver });
  const { control, handleSubmit, clearErrors } = form;

  const switchMode = (login: boolean) => {
    loginMode.current = login;
    setisLogin(login);
    clearErrors();
  };

  const onSubmit = async (values: SignupType) => {
    setDisableBtn(true);
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    try {
      const response = await fetchWithAuth(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();

      if (response.ok) {
        toast.success(data.message);
        startNavProgress();
        // A full page load so the server renders the header with the new
        // session; a client-side push can keep the signed-out header.
        window.location.assign('/explore');
        return;
      }
      toast.error(data.message || 'Something went wrong. Please try again.');
    } catch {
      toast.error(
        "We couldn't reach the server. Check your connection and try again.",
      );
    }
    setDisableBtn(false);
  };

  return (
    <div className="container grid flex-1 items-center gap-12 py-10 lg:grid-cols-2 lg:gap-16">
      <div className="hidden lg:block">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Plan · Share · Explore
        </p>
        <h1 className="mt-4 text-5xl font-bold tracking-tight text-foreground">
          Your next trip starts here
        </h1>
        <ul className="mt-6 space-y-2 text-muted-foreground">
          {PERKS.map((perk) => (
            <li key={perk} className="flex items-center gap-3">
              <span className="size-1.5 rounded-full bg-foreground" />
              {perk}
            </li>
          ))}
        </ul>
        <TravelDocsIllustration className="mt-8 w-full max-w-md text-foreground" />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <TravelDocsIllustration className="mx-auto mb-6 h-36 w-auto text-foreground lg:hidden" />

          <div
            role="tablist"
            aria-label="Sign in or register"
            className="mb-6 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-medium"
          >
            {[
              { login: true, label: 'Sign in' },
              { login: false, label: 'Register' },
            ].map(({ login, label }) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={isLogin === login}
                onClick={() => switchMode(login)}
                className={cn(
                  'rounded-md py-1.5 transition-all',
                  isLogin === login
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLogin
              ? 'Sign in to plan, save and share your trips.'
              : 'It only takes a minute. Then plan your first trip.'}
          </p>

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {!isLogin && (
                <FormField
                  control={control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <UserRound className={fieldIcon} />
                          <Input
                            placeholder="janedoe"
                            autoComplete="username"
                            className="pl-9"
                            {...field}
                            value={field.value ?? ''}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                control={control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className={fieldIcon} />
                        <Input
                          placeholder="jane@example.com"
                          type="email"
                          autoComplete="email"
                          className="pl-9"
                          {...field}
                          value={field.value ?? ''}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <LockKeyhole className={fieldIcon} />
                        <Input
                          placeholder="Password"
                          className="px-9"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            isLogin ? 'current-password' : 'new-password'
                          }
                          {...field}
                          value={field.value ?? ''}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    {!isLogin && (
                      <p className="text-xs text-muted-foreground">
                        At least 8 characters, with upper and lower case, a
                        number and one of @$!%*?&amp;
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="mt-2 w-full"
                disabled={disableBtn}
              >
                {disableBtn && <Spinner className="mr-2" />}
                {disableBtn
                  ? isLogin
                    ? 'Signing in…'
                    : 'Creating account…'
                  : isLogin
                    ? 'Sign in'
                    : 'Create account'}
              </Button>
            </form>
          </Form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Just looking?{' '}
            <Link
              href="/explore"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Browse public trips
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

import './globals.css';

import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';

import Footer from '@/components/common/footer';
import Header from '@/components/common/header';
import { NavProgress } from '@/components/common/nav-progress';
import { Toaster } from '@/components/ui/sonner';
import { fetchWithAuth } from '@/lib/auth';

const figtree = localFont({
  src: './fonts/Figtree.ttf',
  weight: '300 900',
});

export const metadata: Metadata = {
  title: 'Journeo',
  description: 'A Trip Planning App!',
};

async function getUser() {
  const cookieStore = cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  if (!accessToken) {
    return null;
  }

  const headers: HeadersInit = {
    cookie: `access_token=${accessToken}`,
  };

  // Never cache: the header must reflect the current sign-in state.
  const res = await fetchWithAuth('/api/user', { headers, cache: 'no-store' });

  if (!res.ok) {
    return null;
  }

  const contentType = res.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    return null;
  }

  try {
    const data = await res.json();
    return data ?? null;
  } catch {
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={figtree.className}>
        <NavProgress />
        <div className="flex min-h-screen flex-col">
          <Header user={user} />
          <main className="flex flex-1 flex-col">{children}</main>
          <Toaster />
          <Footer />
        </div>
      </body>
    </html>
  );
}

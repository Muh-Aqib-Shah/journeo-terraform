import { NextResponse } from 'next/server';

import { searchDestinations } from '@/lib/connection/travel';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const keyword = searchParams.get('query');

  if (!keyword || keyword.trim().length < 2) {
    return NextResponse.json([]);
  }

  try {
    return NextResponse.json(await searchDestinations(keyword));
  } catch (e: any) {
    return NextResponse.json(
      { error: `Destination search is unavailable: ${e.message}` },
      { status: 502 },
    );
  }
}

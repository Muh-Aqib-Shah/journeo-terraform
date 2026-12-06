import { NextResponse } from 'next/server';

import { nearbyActivities } from '@/lib/connection/travel';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));

  if (
    !searchParams.get('lat') ||
    !searchParams.get('lng') ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return NextResponse.json({ error: 'lat & lng required' }, { status: 400 });
  }

  try {
    // Same shape as Amadeus Tours & Activities: { meta, data: [...] }
    return NextResponse.json(await nearbyActivities(lat, lng));
  } catch (err: any) {
    return NextResponse.json(
      { error: `Activity search is unavailable: ${err.message}` },
      { status: 502 },
    );
  }
}

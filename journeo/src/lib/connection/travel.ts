// Free, keyless replacements for the Amadeus Self-Service APIs, which Amadeus
// shut down on 17 July 2026. Both functions return the same shapes the Amadeus
// endpoints did, so the UI, the zod schema and the create_trip_with_data
// procedure are unchanged.
//
//   Destination search      -> Open-Meteo geocoding (GeoNames data)
//   Activities near a point -> Wikipedia GeoSearch + page metadata
//
// Wikipedia has no prices or durations, so those two fields are estimated
// from the kind of place (museum, park, zoo, ...). See CATEGORIES below.

const USER_AGENT = 'Journeo/1.0 (university cloud-computing project)';
const TIMEOUT_MS = 8000;
const MAX_URL = 255; // activity.cover_img and trips.cover_image_url are VARCHAR(255)

export type Destination = {
  name: string;
  city: string;
  country: string;
  geoCode: { latitude: number; longitude: number };
};

export type Activity = {
  id: string;
  type: 'activity';
  name: string;
  shortDescription: string;
  description: string;
  geoCode: { latitude: number; longitude: number };
  pictures: string[];
  bookingLink: string;
  price: { amount: string; currencyCode: string };
  minimumDuration: string;
};

function ttlCache<T>(ttlMs: number, max = 500) {
  const store = new Map<string, { at: number; value: T }>();
  return {
    get(key: string): T | undefined {
      const hit = store.get(key);
      if (hit && Date.now() - hit.at < ttlMs) return hit.value;
      store.delete(key);
      return undefined;
    },
    set(key: string, value: T) {
      if (store.size >= max) store.delete(store.keys().next().value as string);
      store.set(key, { at: Date.now(), value });
    },
  };
}

const HOUR = 60 * 60 * 1000;
const destinationCache = ttlCache<Destination[]>(HOUR);
const activityCache = ttlCache<{ meta: object; data: Activity[] }>(HOUR);

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// GET JSON. On 429/503 (rate limited) wait as asked, up to 3 s, and retry once.
async function getJson(url: URL, retry = true): Promise<any> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  if ((res.status === 429 || res.status === 503) && retry) {
    const seconds = Number(res.headers.get('retry-after')) || 1;
    await wait(Math.min(seconds, 3) * 1000);
    return getJson(url, false);
  }
  if (!res.ok) throw new Error(`${url.hostname} returned ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------- destinations

export async function searchDestinations(
  keyword: string,
): Promise<Destination[]> {
  const key = keyword.trim().toLowerCase();
  const cached = destinationCache.get(key);
  if (cached) return cached;

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', keyword.trim());
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const json = await getJson(url);

  // Populated places only (GeoNames feature codes PPL, PPLA, PPLC, ...),
  // matching Amadeus's CITY results.
  const results: Destination[] = (json.results ?? [])
    .filter((r: any) => /^PPL/.test(r.feature_code ?? ''))
    .map((r: any) => ({
      name: r.name,
      city: r.name,
      country: r.country ?? r.country_code ?? '',
      geoCode: { latitude: r.latitude, longitude: r.longitude },
    }));

  destinationCache.set(key, results);
  return results;
}

// ------------------------------------------------------------------ activities

// Wikipedia coordinate types for visitable places. Pages with no type are
// kept and judged by their description; any other type (city, edu,
// railwaystation, airport, event, ...) is dropped.
const PLACE_TYPES = [
  'landmark',
  'isle',
  'waterbody',
  'mountain',
  'forest',
  'glacier',
];

// Not something a visitor books or visits.
const EXCLUDE =
  /\b(list of|station|metro|railway|airport|school|grande [ée]cole|college|university|academy|institute|patriarchate|hospital|clinic|dispensary|jail|prison|court|tribunal|police|agency|company|corporation|conglomerates?|organi[sz]ation|foundation|bank|exchange|ministry|assembly|legislature|secretariat|parliament|embassy|consulate|street|road|avenue|lane|neighbou?rhood|locality|colony|town|district|arrondissement|commune|suburb|village|quarter|attacks?|bombing|murder|siege|battle|fire|floods?|disaster|riots?|archdiocese|diocese|demolished|destroyed|defunct|closed|ceremony|hotel|office|headquarters|residential|apartments?|former (museum|restaurant|cinema|theatre|theater|gallery|club|bookstore|cafe|market))\b/;

// First match wins. Prices are rough per-person estimates in USD.
const CATEGORIES: { re: RegExp; price: number; duration: string }[] = [
  {
    re: /\b(zoo|aquarium|safari|amusement|theme park|water park)\b/,
    price: 25,
    duration: '3 hours',
  },
  {
    re: /\b(museum|gallery|science cent(re|er)|planetarium)\b/,
    price: 15,
    duration: '2 hours',
  },
  {
    re: /\b(palace|castle|fort|fortress|citadel|haveli)\b/,
    price: 15,
    duration: '2 hours',
  },
  {
    re: /\b(opera|theat(re|er)|concert hall|cinema|jazz club)\b/,
    price: 30,
    duration: '2 hours',
  },
  {
    re: /\b(stadium|cricket ground|sports complex)\b/,
    price: 10,
    duration: '3 hours',
  },
  {
    re: /\b(tower|minar|lighthouse|observation deck|viewpoint)\b/,
    price: 10,
    duration: '1 hour',
  },
  {
    re: /\b(cathedral|church|basilica|abbey|chapel|mosque|masjid|temple|mandir|gurdwara|gurdware|synagogue|shrine|monastery|convent)\b/,
    price: 0,
    duration: '1 hour',
  },
  {
    re: /\b(tomb|mausoleum|monument|memorial|statue|fountain|gate|column|archaeological|ruins|historic|historical|heritage|landmark)\b/,
    price: 0,
    duration: '1 hour',
  },
  {
    re: /\b(park|garden|square|plaza|beach|lake|island|bridge|promenade|waterfront|harbou?r|river|hill|mountain|forest|recreational)\b/,
    price: 0,
    duration: '1 hour',
  },
  {
    re: /\b(market|bazaar|mall|bookstore|bookshop|caf[eé]|restaurant|food street)\b/,
    price: 10,
    duration: '1 hour',
  },
  { re: /\b(library)\b/, price: 0, duration: '1 hour' },
];

type Candidate = {
  page: any;
  category: (typeof CATEGORIES)[number];
  pictures: string[];
};

function wikiUrl(params: Record<string, string>) {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  const all = {
    action: 'query',
    format: 'json',
    formatversion: '2',
    ...params,
  };
  Object.entries(all).forEach(([k, v]) => url.searchParams.set(k, v));
  return url;
}

function pictureFor(page: any): string[] {
  const thumb: string | undefined = page?.thumbnail?.source;
  if (thumb && thumb.length <= MAX_URL) return [thumb];
  if (page?.pageimage) {
    // Shorter redirect to the same 640px thumbnail.
    const short = `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(page.pageimage)}?width=640`;
    if (short.length <= MAX_URL) return [short];
  }
  return [];
}

export async function nearbyActivities(lat: number, lng: number) {
  const key = `${lat.toFixed(3)}_${lng.toFixed(3)}`;
  const cached = activityCache.get(key);
  if (cached) return cached;

  // 1. One request: up to 500 geotagged articles within 10 km, each with its
  //    coordinate type, short description, URL and article length.
  const geo = await getJson(
    wikiUrl({
      generator: 'geosearch',
      ggscoord: `${lat}|${lng}`,
      ggsradius: '10000',
      ggslimit: '500',
      prop: 'coordinates|description|info',
      coprop: 'type',
      coprimary: 'primary',
      colimit: 'max',
      inprop: 'url',
    }),
  );

  // 2. Keep places a visitor would go to, most notable first (article length
  //    is a good proxy), and look up photos for the top 40 in one request.
  const candidates: Candidate[] = (geo.query?.pages ?? [])
    .map((p: any) => {
      const type: string = p.coordinates?.[0]?.type ?? '';
      if (type && !PLACE_TYPES.some((t) => type.startsWith(t))) return null;
      const text = `${p.title} ${p.description ?? ''}`.toLowerCase();
      if (EXCLUDE.test(text)) return null;
      const category = CATEGORIES.find((c) => c.re.test(text));
      return category ? { page: p, category, pictures: [] } : null;
    })
    .filter(Boolean)
    .sort((a: Candidate, b: Candidate) => b.page.length - a.page.length)
    .slice(0, 40);
  if (!candidates.length) {
    const empty = { meta: { count: 0, source: 'wikipedia' }, data: [] };
    activityCache.set(key, empty);
    return empty;
  }

  const images = await getJson(
    wikiUrl({
      pageids: candidates.map((c) => c.page.pageid).join('|'),
      prop: 'pageimages',
      piprop: 'thumbnail|name',
      pithumbsize: '640',
      pilimit: '50',
    }),
  );
  const imageById = new Map<number, any>(
    (images.query?.pages ?? []).map((p: any) => [p.pageid, p]),
  );
  // 3. The 20 best, places with a photo first, and a three-sentence
  //    plain-text introduction for each.
  const chosen = candidates
    .map((c, rank) => ({
      c: { ...c, pictures: pictureFor(imageById.get(c.page.pageid)) },
      rank,
    }))
    .sort(
      (a, b) =>
        Number(b.c.pictures.length > 0) - Number(a.c.pictures.length > 0) ||
        a.rank - b.rank,
    )
    .slice(0, 20)
    .map(({ c }) => c);

  const ex = await getJson(
    wikiUrl({
      pageids: chosen.map((c) => c.page.pageid).join('|'),
      prop: 'extracts',
      exintro: '1',
      explaintext: '1',
      exsentences: '3',
      exlimit: '20',
    }),
  );
  const extracts = new Map<number, string>(
    (ex.query?.pages ?? [])
      .filter((p: any) => p.extract)
      .map((p: any) => [p.pageid, p.extract]),
  );

  const data: Activity[] = chosen.map(({ page, category, pictures }) => {
    const short = page.description ?? page.title;
    const point = page.coordinates?.[0];
    return {
      id: `wiki-${page.pageid}`,
      type: 'activity',
      name: String(page.title).slice(0, 255),
      shortDescription: short,
      description: (extracts.get(page.pageid) ?? short).slice(0, 1000),
      geoCode: point
        ? { latitude: point.lat, longitude: point.lon }
        : { latitude: lat, longitude: lng },
      pictures,
      bookingLink: page.fullurl,
      price: { amount: category.price.toFixed(2), currencyCode: 'USD' },
      minimumDuration: category.duration,
    };
  });

  const result = { meta: { count: data.length, source: 'wikipedia' }, data };
  activityCache.set(key, result);
  return result;
}

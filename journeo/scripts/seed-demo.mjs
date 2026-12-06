import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

// Fills a running Journeo with demo travellers, public trips, likes and
// comments, using only the public API (the same calls the UI makes), so trips
// get real places and photos from the destination and activity search.
//
//   node scripts/seed-demo.mjs --url https://xxxx.cloudfront.net [--dry-run]
//
// Safe to re-run: existing users log in, existing trips (same title), likes
// and comments are skipped. Accounts use reserved @example.com addresses.
// SEED_PASSWORD sets their shared password; otherwise one is generated and
// written to scripts/results/seed-accounts.csv.

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const origin = (arg('--url') ?? process.env.JOURNEO_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const dryRun = process.argv.includes('--dry-run');
// Meets the sign-in form's rules: upper, lower, digit and one of @$!%*?&.
const password = process.env.SEED_PASSWORD ?? `Wander-${randomBytes(4).toString('hex')}-26!A`;

const USERS = [
  'sofia.marquez', 'arjun.mehta', 'emily.carter', 'kenji.watanabe',
  'amara.okafor', 'lucas.bernard', 'hannah.schmidt', 'omar.haddad',
  'chloe.nguyen', 'daniel.kowalski', 'isabella.rossi', 'liam.walsh',
  'zara.ahmed', 'mateo.silva',
];

// owner, place search, country to pick, start date, days, title, description,
// comments as [author, text].
const TRIPS = [
  ['sofia.marquez', 'Lisbon', 'Portugal', '2026-09-18', 4, 'Lisbon in four slow days',
    'Tram 28, custard tarts still warm from the oven and a sunset from a different miradouro every evening. Mornings for the sights, afternoons for getting lost in Alfama.',
    [['isabella.rossi', 'Saving this for April. Did you need to book anything ahead?'],
     ['sofia.marquez', '@isabella.rossi only the Jerónimos Monastery, the queue gets long after 10.'],
     ['liam.walsh', 'Pastéis de Belém is worth the line, I agree 100%.']]],
  ['sofia.marquez', 'Mexico City', 'Mexico', '2027-03-11', 5, 'Mexico City: murals, markets and tacos',
    'Five days of Frida, Diego Rivera murals and far too many tacos al pastor. Book the Frida Kahlo museum a week ahead, it sells out.',
    [['mateo.silva', 'Chapultepec on a Sunday is wild, so many families out.'],
     ['zara.ahmed', 'Bookmarking this, going in March too!']]],
  ['arjun.mehta', 'Kyoto', 'Japan', '2026-04-02', 5, 'Temples and tea in Kyoto',
    'Cherry blossom week. We started at 7am every day to beat the crowds at the big shrines and it made all the difference. Wear shoes you can slip off.',
    [['kenji.watanabe', 'Great order for the temples. Fushimi Inari before 8 is the way.'],
     ['chloe.nguyen', 'This looks dreamy. How busy was it during the blossom?'],
     ['arjun.mehta', '@chloe.nguyen busy after 10am, quiet before. Go early!'],
     ['emily.carter', 'Adding the tea house stop to my list, thank you.']]],
  ['arjun.mehta', 'Lahore', 'Pakistan', '2026-11-20', 3, 'Lahore: Mughal history and food street',
    'My parents\' city. Badshahi Mosque at sunset, the Walled City on foot and an evening at food street. Come hungry and plan nothing after 8pm except dinner.',
    [['zara.ahmed', 'The view of Badshahi from the food street rooftops is unreal.'],
     ['omar.haddad', 'Three days feels short for Lahore, but this is a solid plan.']]],
  ['emily.carter', 'Edinburgh', 'United Kingdom', '2026-10-09', 3, 'A long weekend in Edinburgh',
    'Castle, closes and a very windy climb up Arthur\'s Seat. The whole city is walkable, we never took a single bus.',
    [['liam.walsh', 'Arthur\'s Seat at sunrise is worth the early alarm.'],
     ['hannah.schmidt', 'Love how compact this is. Perfect for a first visit.']]],
  ['emily.carter', 'Reykjavik', 'Iceland', '2027-02-15', 4, 'Reykjavik in winter',
    'Our base for chasing the northern lights. The city is small and lovely, with great museums for the stormy days and hot pools for the cold ones.',
    [['daniel.kowalski', 'Hope you get clear skies for the aurora!'],
     ['amara.okafor', 'Winter Iceland is on my bucket list. Following this one.']]],
  ['kenji.watanabe', 'Seoul', 'South Korea', '2026-05-20', 5, 'Seoul: palaces by day, markets by night',
    'Hanbok rental for Gyeongbokgung, Bukchon in the quiet morning hours and night markets every evening. The subway is spotless and easy.',
    [['chloe.nguyen', 'Gwangjang market was my favourite part of Seoul!'],
     ['arjun.mehta', 'How did you split the days between the palaces?'],
     ['kenji.watanabe', '@arjun.mehta one big palace per morning, then markets and cafes.']]],
  ['kenji.watanabe', 'Sydney', 'Australia', '2027-01-08', 4, 'Sydney harbour summer',
    'First trip down under. Ferries everywhere, the Opera House at golden hour and a long walk around the harbour. Pack sunscreen, then pack more.',
    [['liam.walsh', 'Take the Manly ferry at least once, best value harbour cruise there is.'],
     ['amara.okafor', 'January in Sydney sounds perfect right now.'],
     ['sofia.marquez', 'Gorgeous photos. Saving it!']]],
  ['amara.okafor', 'Cape Town', 'South Africa', '2026-10-24', 5, 'Cape Town, mountain to sea',
    'Table Mountain, the colourful Bo-Kaap and a slow day at Kirstenbosch. Keep one spare day in the plan, the wind closes the cable car more than you would think.',
    [['lucas.bernard', 'The spare day tip is gold. Ours got closed twice.'],
     ['mateo.silva', 'Cape Town is so underrated. Great list.'],
     ['isabella.rossi', 'How many days would you say is the minimum?'],
     ['amara.okafor', '@isabella.rossi five if you skip the winelands, a week if not.']]],
  ['amara.okafor', 'Marrakesh', 'Morocco', '2027-04-02', 3, 'Marrakesh medina weekend',
    'Three days of souks, riads and mint tea. The medina is a maze, so download an offline map before you go and accept that you will get lost anyway.',
    [['omar.haddad', 'Jemaa el-Fnaa at night is an experience everyone should have once.'],
     ['hannah.schmidt', 'Was it very hot in April?']]],
  ['lucas.bernard', 'Paris', 'France', '2026-06-12', 4, 'Paris for first-timers',
    'All the classics in four days without rushing: the Louvre, Montmartre, a picnic by the Seine and the Eiffel Tower sparkling on the hour after dark.',
    [['emily.carter', 'This is exactly the pace I like. No 6am starts!'],
     ['sofia.marquez', 'The Louvre needs a whole morning at least, good call.'],
     ['daniel.kowalski', 'Saving this for my parents\' anniversary trip.']]],
  ['lucas.bernard', 'Istanbul', 'Turkey', '2026-12-18', 5, 'Istanbul between two continents',
    'Hagia Sophia, the Grand Bazaar and ferries across the Bosphorus for the price of a coffee. Planning to try a different simit every single day.',
    [['omar.haddad', 'Do the ferry to Kadıköy for dinner, the Asian side food scene is great.'],
     ['zara.ahmed', 'Have the best time! Five days is a good amount.']]],
  ['hannah.schmidt', 'Vienna', 'Austria', '2026-12-11', 3, 'Vienna coffee houses and palaces',
    'Christmas market season. Schönbrunn in the frost, Sachertorte in an old coffee house and an evening at the opera in standing-room tickets.',
    [['isabella.rossi', 'Standing-room opera tickets are such a good tip.'],
     ['lucas.bernard', 'Vienna in December is magical. Enjoy!']]],
  ['hannah.schmidt', 'Prague', 'Czechia', '2027-05-06', 3, 'Prague old town in three days',
    'Charles Bridge at dawn, the castle district in the afternoon and beer gardens with a view in the evening. Very easy on the budget.',
    [['daniel.kowalski', 'Letná beer garden at sunset, you will not regret it.'],
     ['emily.carter', 'Adding this right after my Edinburgh trip.']]],
  ['omar.haddad', 'Rome', 'Italy', '2026-08-03', 5, 'Rome: three thousand years in five days',
    'Colosseum, Forum and Palatine on day one, then a slower pace with churches, piazzas and gelato. Book the Vatican for the first slot of the day.',
    [['isabella.rossi', 'As a Roman I approve this itinerary. Trastevere for dinner!'],
     ['chloe.nguyen', 'August in Rome though... how did you handle the heat?'],
     ['omar.haddad', '@chloe.nguyen indoor sights from 1 to 4 and a lot of water.']]],
  ['omar.haddad', 'Athens', 'Greece', '2027-01-20', 3, 'Athens: ruins, rooftops and souvlaki',
    'The Acropolis at opening time, the old Plaka streets in the afternoon and dinner on a rooftop facing the Parthenon. January means almost no queues.',
    [['zara.ahmed', 'Watching the Acropolis light up from a rooftop is unbeatable.'],
     ['lucas.bernard', 'The Acropolis Museum is just as good as the site itself.']]],
  ['chloe.nguyen', 'Hanoi', 'Vietnam', '2026-07-14', 4, 'Hanoi street food and the old quarter',
    'Pho for breakfast, egg coffee in the afternoon and bun cha for dinner. The old quarter is chaotic in the best way. Cross the road slowly and steadily.',
    [['kenji.watanabe', 'Egg coffee changed my life, no exaggeration.'],
     ['mateo.silva', 'This makes me so hungry.'],
     ['arjun.mehta', 'Did you go to Ha Long Bay as well?']]],
  ['chloe.nguyen', 'Bangkok', 'Thailand', '2027-02-02', 4, 'Bangkok temples and the river',
    'Grand Palace and Wat Pho on the first morning, longtail boats on the canals, and rooftop sunsets. February is dry and not too hot.',
    [['liam.walsh', 'Wat Arun at sunset from the other side of the river is the best view.'],
     ['hannah.schmidt', 'Following! Going in March.']]],
  ['daniel.kowalski', 'London', 'United Kingdom', '2026-12-20', 7, 'London theatre week at Christmas',
    'A West End show every night over the holidays, galleries in the mornings (most are free) and Trafalgar Square lit up for Christmas. Book the shows early, December sells out.',
    [['emily.carter', 'A show every night? This is my dream week.'],
     ['lucas.bernard', 'Do the South Bank walk at dusk when the lights come on.'],
     ['sofia.marquez', 'The National Gallery is worth a second morning honestly.'],
     ['kenji.watanabe', 'Saving this for next winter.']]],
  ['daniel.kowalski', 'Barcelona', 'Spain', '2026-05-01', 4, 'Barcelona Gaudí trail',
    'Sagrada Família, Park Güell and Casa Batlló, with beach afternoons in between. Book every Gaudí ticket online, the door queues are hours long.',
    [['sofia.marquez', 'The Sagrada Família inside at 5pm with the sun through the glass, wow.'],
     ['isabella.rossi', 'Great mix of sights and beach time.']]],
  ['isabella.rossi', 'Amsterdam', 'Netherlands', '2026-04-17', 3, 'Amsterdam by bike',
    'Tulip season. We rented bikes on day one and never gave them back until we left. Canals, museums and a lot of apple pie.',
    [['hannah.schmidt', 'Rijksmuseum early in the morning is so peaceful.'],
     ['lucas.bernard', 'Biking in Amsterdam is scary for the first hour then amazing.']]],
  ['isabella.rossi', 'Dubrovnik', 'Croatia', '2026-09-05', 4, 'Dubrovnik and the city walls',
    'Walk the walls first thing in the morning before the cruise ships arrive, then kayak around the old town. September water is still warm.',
    [['amara.okafor', 'Kayaking around the walls looks incredible.'],
     ['omar.haddad', 'Early walls walk is a must, agreed.']]],
  ['liam.walsh', 'Melbourne', 'Australia', '2026-11-27', 3, 'Melbourne laneways and coffee',
    'Flat whites, street art laneways and a day at the gardens. Four seasons in one day is not a joke, bring a jacket even in summer.',
    [['kenji.watanabe', 'Need this list for after Sydney!'],
     ['zara.ahmed', 'The laneway cafes are the best part of Melbourne.']]],
  ['liam.walsh', 'Singapore', 'Singapore', '2027-03-20', 3, 'Singapore 72-hour stopover',
    'Gardens by the Bay light show, hawker centres for every meal and the waterfront at night. Clean, easy and so much good food.',
    [['chloe.nguyen', 'Hawker centres are the reason I want to go back.'],
     ['daniel.kowalski', 'Perfect stopover plan.']]],
  ['zara.ahmed', 'Buenos Aires', 'Argentina', '2026-08-22', 5, 'Buenos Aires: tango and long dinners',
    'San Telmo on Sunday for the market, a tango show, Recoleta and dinners that start at 10pm. The city has a European feel with its own rhythm.',
    [['mateo.silva', 'Dinner at 10 is early for Buenos Aires!'],
     ['sofia.marquez', 'San Telmo market is so much fun.']]],
  ['zara.ahmed', 'Florence', 'Italy', '2027-04-23', 3, 'Florence art weekend',
    'The Uffizi, the Duomo climb and sunset at Piazzale Michelangelo. Small enough to see on foot and every corner is beautiful.',
    [['isabella.rossi', 'Book the Duomo dome climb early, it sells out in spring.'],
     ['arjun.mehta', 'This is so well organised.']]],
  ['mateo.silva', 'Cusco', 'Peru', '2026-06-25', 4, 'Cusco before Machu Picchu',
    'Four days to get used to the altitude before the trek. Inca walls, the San Pedro market and coca tea. Take it slow on day one.',
    [['amara.okafor', 'Altitude is no joke, smart to give it four days.'],
     ['zara.ahmed', 'How was the trek after?']]],
  ['mateo.silva', 'Rio de Janeiro', 'Brazil', '2027-02-26', 5, 'Rio: beaches and big views',
    'Carnival week. Sugarloaf at sunset, Christ the Redeemer early, and Ipanema every afternoon. Leave valuables at the hotel and enjoy.',
    [['zara.ahmed', 'Carnival week! Have the best time.'],
     ['liam.walsh', 'Sugarloaf at sunset is unbeatable.']]],
];

// Deterministic pseudo-random numbers, seeded per trip, so re-runs agree.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, { cookie, body, expect = [200] } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(origin + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!expect.includes(res.status)) {
    throw new Error(`${path} returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  return res;
}

const cookies = new Map();
async function signIn(username) {
  if (cookies.has(username)) return cookies.get(username);
  const email = `${username}@example.com`;
  await call('/api/auth/register', { body: { username, email, password }, expect: [201, 400] });
  const res = await call('/api/auth/login', { body: { email, password }, expect: [200, 400, 401] });
  if (res.status !== 200) {
    throw new Error(`${username} exists with a different password; set SEED_PASSWORD to the one used before`);
  }
  const access = res.headers.getSetCookie().find((c) => c.startsWith('access_token='));
  cookies.set(username, access.split(';')[0]);
  return cookies.get(username);
}

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Places whose Wikipedia photo makes a poor trip cover (a logo, a sign, a
// nude statue).
const AVOID = {
  'Sydney harbour summer': /State Library/,
  'Lahore: Mughal history and food street': /Zoo/,
  'Florence art weekend': /David \(Michelangelo\)/,
};

async function planTrip([owner, query, country, start, days, title, description]) {
  const places = await (await call(`/api/search-destinations?query=${encodeURIComponent(query)}`)).json();
  const place = places.find((p) => p.country === country) ?? places[0];
  if (!place) throw new Error(`No destination found for ${query}`);
  // Wikipedia rate-limits bursts (the app answers 502), so back off and retry.
  let data;
  for (let attempt = 1; !data; attempt += 1) {
    const res = await call(
      `/api/activities?lat=${place.geoCode.latitude}&lng=${place.geoCode.longitude}`,
      { expect: [200, 502] },
    );
    if (res.status === 200) ({ data } = await res.json());
    else if (attempt === 5) throw new Error(`Activity search kept failing for ${query}`);
    else await sleep(attempt * 15000);
  }
  await sleep(4000);
  // Real but unlikely holiday stops (stadiums, cemeteries, office blocks).
  const dull = /(^list of|^\d|building|courthouse|stadium|stadion|est[aá]di|cricket ground|cemetery|transit|\bmall\b|landmark 72|cinema)/i;
  const avoid = AVOID[title];
  const withPhoto = data.filter(
    (a) => a.pictures.length > 0 && !dull.test(a.name) && !(avoid && avoid.test(a.name)),
  );
  const n = Math.max(1, Math.min(days, withPhoto.length));
  const perDay = Math.max(1, Math.min(3, Math.floor(withPhoto.length / n)));
  const iteinary = Array.from({ length: n }, (_, i) => ({
    day: i + 1,
    date: addDays(start, i),
    activities: withPhoto.slice(i * perDay, (i + 1) * perDay).map((a) => ({
      ...a,
      price: { ...a.price, amount: Number(a.price.amount) },
    })),
  }));
  return {
    owner,
    body: {
      name: title,
      destination: place.city,
      description,
      duration: { from: start, to: addDays(start, n - 1) },
      visibility: true,
      iteinary,
    },
    summary: `${title} -> ${place.city}, ${place.country}: ${n} days x ${perDay} of ${withPhoto.length} with photos`,
  };
}

console.log(`Seeding ${origin}${dryRun ? ' (dry run)' : ''}`);

// 1. Trips, created by their owners.
const only = arg('--only');
const recreate = arg('--recreate');
const socialOnly = process.argv.includes('--social-only');
for (const trip of TRIPS.filter((t) => !socialOnly && (!only || t[5].includes(only)))) {
  const plan = await planTrip(trip);
  console.log(plan.summary);
  if (dryRun) {
    plan.body.iteinary.forEach((d) => console.log(`   day ${d.day}: ${d.activities.map((a) => a.name).join(' | ')}`));
    continue;
  }
  const cookie = await signIn(plan.owner);
  const { data: mine } = await (await call('/api/my-trips', { cookie })).json();
  const existing = mine.find((t) => t.title === plan.body.name);
  // --recreate "<title text>" replaces matching trips (their likes and comments go too).
  if (existing && recreate && plan.body.name.includes(recreate)) {
    await call('/api/my-trips/delete', { cookie, body: { tripId: existing.trip_id } });
  } else if (existing) continue;
  await call('/api/create-trip', { cookie, body: plan.body });
  await sleep(200);
}
if (dryRun) process.exit(0);

// 2. Likes: a long-tailed number per public trip, from people other than the
// owner. The plan depends only on each trip's title, so re-runs converge:
// missing likes are added and extra likes from demo users are removed.
const anon = await (await call('/api/explore/trips')).json();
const publicTrips = anon.data;
const seedFor = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
const wanted = new Map(USERS.map((u) => [u, new Set()]));
for (const t of publicTrips) {
  const r = mulberry32(seedFor(t.title));
  const others = USERS.filter((u) => u !== t.username);
  const count = Math.min(others.length, Math.floor(r() ** 1.8 * 11) + 1);
  others
    .map((u) => [r(), u])
    .sort((a, b) => a[0] - b[0])
    .slice(0, count)
    .forEach(([, u]) => wanted.get(u).add(t.trip_id));
}
let liked = 0;
let unliked = 0;
for (const user of USERS) {
  const cookie = await signIn(user);
  const { data } = await (await call('/api/explore/trips', { cookie })).json();
  for (const t of data) {
    const want = wanted.get(user).has(t.trip_id);
    const has = Boolean(Number(t.isLiked));
    if (want !== has) {
      await call('/api/explore/trips/toggleFavourite', { cookie, body: { tripId: t.trip_id } });
      if (want) liked += 1;
      else unliked += 1;
    }
  }
}

// 3. Comments, posted in conversation order (the page lists them oldest first).
let commented = 0;
const extra = { 'Vacation to Greece': [['emily.carter', 'Short and sweet. Greece is next on my list too!']] };
for (const t of publicTrips) {
  const planned = TRIPS.find((p) => p[5] === t.title)?.[7] ?? extra[t.title] ?? [];
  if (!planned.length) continue;
  const existing = await (await call(`/api/explore/trips/comment/get?id=${t.trip_id}`)).json();
  for (const [author, text] of planned) {
    if (existing.some((c) => c.username === author && c.comment_text === text)) continue;
    await call('/api/explore/trips/comment/add', {
      cookie: await signIn(author),
      body: { tripId: t.trip_id, comment: text },
    });
    commented += 1;
    await sleep(1100); // distinct timestamps keep the thread order stable
  }
}

mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
writeFileSync(
  new URL('./results/seed-accounts.csv', import.meta.url),
  `username,email,password\n${USERS.map((u) => `${u},${u}@example.com,${password}`).join('\n')}\n`,
);
console.log(`Done: ${USERS.length} users, ${publicTrips.length} public trips, ${liked} likes added, ${unliked} removed, ${commented} new comments.`);
console.log('Accounts saved to scripts/results/seed-accounts.csv');

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// End-to-end check of the user journey against a running Journeo:
//   node scripts/smoke-local.mjs [--url https://xxxx.cloudfront.net]
// Defaults to http://127.0.0.1:3000 (local run or SSM tunnel). Writes one
// disposable user and trip.
const urlFlag = process.argv.indexOf('--url');
const origin = (urlFlag >= 0 ? process.argv[urlFlag + 1] : process.env.JOURNEO_URL) ?? 'http://127.0.0.1:3000';
const username = 'test-' + randomUUID();
const credentials = { username, email: username + '@example.invalid', password: randomUUID() };
let cookie;

async function request(path, expectedStatus, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(origin + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: JSON.stringify(body),
  });
  assert.equal(response.status, expectedStatus, path + ' returned ' + response.status);
  return response;
}

await request('/api/auth/register', 201, credentials);
const login = await request('/api/auth/login', 200, credentials);
const accessCookie = login.headers.getSetCookie().find(value => value.startsWith('access_token='));
assert.ok(accessCookie, 'Login must issue an access cookie');
cookie = accessCookie.split(';')[0];

// Destination search and activities, as the Create Trip form uses them.
const places = await (await request('/api/search-destinations?query=Paris', 200)).json();
const paris = places.find(p => p.country === 'France');
assert.ok(paris && typeof paris.geoCode.latitude === 'number', 'Destination search should find Paris, France');
const { data: activities } = await (await request(`/api/activities?lat=${paris.geoCode.latitude}&lng=${paris.geoCode.longitude}`, 200)).json();
assert.ok(activities.length > 0, 'Activity search should return places near Paris');
const real = activities.find(a => a.pictures.length > 0) ?? activities[0];
for (const field of ['name', 'description', 'minimumDuration']) assert.ok(real[field], `activity.${field} missing`);
assert.ok(real.pictures.every(p => p.length <= 255), 'Picture URLs must fit VARCHAR(255)');

const title = 'Paris smoke test';
const date = '2026-12-10';
const realActivity = { ...real, price: { ...real.price, amount: Number(real.price.amount) } };
await request('/api/create-trip', 200, {
  name: title, destination: paris.city, description: 'End-to-end integration test',
  duration: { from: date, to: date }, visibility: false,
  iteinary: [{ day: 1, date, activities: [realActivity, {
    name: 'Museum', description: 'Visit', pictures: [],
    price: { amount: 15, currencyCode: 'USD' },
    geoCode: { latitude: 48.86, longitude: 2.34 }, minimumDuration: '1 hour',
  }] }],
});
const trips = await (await request('/api/my-trips', 200)).json();
const saved = trips.data.find(trip => trip.title === title);
assert.ok(saved, 'The authenticated user should see the saved trip');
assert.equal(Number(saved.budget_estimate), 15 + realActivity.price.amount);
console.log(`Passed registration, login, destination search (${places.length} places), activity search (${activities.length} near Paris, used "${real.name}"), trip creation and readback.`);

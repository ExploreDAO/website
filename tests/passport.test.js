import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCatalog, restore, checkIn, issuePreview } from '../public/passport.js';

const venues = validateCatalog(JSON.parse(readFileSync('public/venues.json')));
const [coffee, clay] = venues;

test('each station gives a different preview once', () => {
  let saved = new Set();
  for (const venue of venues) {
    const station = checkIn(venues, venue.id, 'explore:v1:' + venue.id);
    const consent = {venue: venue.id, collectible: venue.collectible};
    saved = issuePreview(venues, station, venue.id, saved, consent);
    assert.throws(() => issuePreview(venues, station, venue.id, saved, consent), /Already collected/);
  }
  assert.equal(saved.size, 3);
  assert.equal(new Set(venues.map(v => v.collectible)).size, saved.size);
});

test('a check-in must match the selected stop, version and issuer', () => {
  for (const bad of ['explore:v1:clay-room', 'explore:v2:harbor-roast', 'explore:v1:harbor-roast\n', null]) {
    assert.throws(() => checkIn(venues, coffee.id, bad));
  }
  assert.throws(() => checkIn(venues, 'unknown', 'explore:v1:unknown'));
  assert.throws(() => issuePreview(venues, coffee, clay.id, new Set(), {venue: clay.id, collectible: coffee.collectible}), /Wrong business/);
});

test('restore tolerates corrupt, repeated or stale entries', () => {
  for (const bad of ['{', null, '{}', '"harbor-roast"']) assert.equal(restore(venues, bad).size, 0);
  assert.deepEqual([...restore(venues, '["clay-room","clay-room","ghost",1]')], ['clay-room']);
});

test('catalog rejects ambiguous or unsafe venue IDs and methods', () => {
  for (const id of ['../art', '', 'a--b', '-a', 'a-', 'A', 'a'.repeat(33)]) {
    assert.throws(() => validateCatalog([{...coffee, id}]));
  }
  assert.throws(() => validateCatalog([coffee, coffee]));
  assert.throws(() => validateCatalog([{...coffee, method:'SMS'}]));
});

test('declining or switching the venue or artwork prevents issuance', () => {
  for (const consent of [undefined, {venue: clay.id, collectible: coffee.collectible},
    {venue: coffee.id, collectible: clay.collectible}]) {
    assert.throws(() => issuePreview(venues, coffee, coffee.id, new Set(), consent), /consent required/);
  }
});

test('metadata points back to the same print and visit as the catalog', () => {
  for (const v of venues) {
    const metadata = JSON.parse(readFileSync('public/metadata/' + v.id + '.json'));
    assert.equal(metadata.name, v.collectible);
    assert.equal(metadata.description, v.description);
    assert.equal(metadata.image, 'https://exploredao.github.io/website/art/' + v.id + '.svg');
    assert.equal(metadata.external_url, 'https://exploredao.github.io/website/#' + v.id);
    assert.equal(metadata.attributes[0].value, v.name);
    assert.equal(metadata.attributes[1].value, v.activity);
  }
});

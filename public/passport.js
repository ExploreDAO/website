// Readable station IDs are public hints. Staff approval here is a simulation.
export function validateCatalog(venues) {
  if (!Array.isArray(venues) || !venues.length) throw Error('Missing venues');
  const ids = new Set();
  for (const venue of venues) {
    const {id, method} = venue;
    if (typeof id !== 'string' || id.length > 32 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)
        || ids.has(id) || !['NFC', 'BLE'].includes(method)
        || ['name', 'activity', 'description', 'instructions', 'collectible'].some(
          key => typeof venue[key] !== 'string' || !venue[key].trim())) {
      throw Error('Invalid or duplicate venue');
    }
    ids.add(id);
  }
  return venues;
}

export function restore(venues, saved) {
  let ids;
  try { ids = JSON.parse(saved); } catch { return new Set(); }
  return new Set(Array.isArray(ids) ? ids.filter(id => venues.some(v => v.id === id)) : []);
}

export function checkIn(venues, selected, payload) {
  const venue = venues.find(v => v.id === selected);
  if (!venue || payload !== 'explore:v1:' + venue.id) throw Error('Station does not match this visit');
  return venue;
}

export function issuePreview(venues, checkedIn, issuer, collected, consent) {
  if (!consent || consent.venue !== issuer || consent.collectible !== checkedIn?.collectible) {
    throw Error('Visitor consent required for this collectible');
  }
  if (!venues.includes(checkedIn) || issuer !== checkedIn.id) throw Error('Wrong business');
  if (collected.has(issuer)) throw Error('Already collected');
  return new Set([...collected, issuer]);
}

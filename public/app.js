import { validateCatalog, checkIn, issuePreview, restore } from './passport.js';

const $ = selector => document.querySelector(selector);
const storageKey = 'exploredao.passport.v1';
const modal = $('dialog');
const body = $('#content');
const feedback = $('#feedback');
const sessionWarning = 'Storage is unavailable. Your previews will last until you reload.';
let venues, collected, focusId;
modal.addEventListener('close', () => {
  if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function action(text, handle, style = 'primary') {
  const button = element('button', text, style);
  button.onclick = handle;
  return button;
}

function print(venue) {
  const art = element('img', '', 'print');
  art.src = 'art/' + venue.id + '.svg';
  art.alt = venue.collectible + ' collectible';
  return art;
}

function display(label, title, ...elements) {
  const heading = element('h2', title);
  heading.id = 'title';
  heading.tabIndex = -1;
  body.replaceChildren(element('p', label, 'label'), heading, ...elements);
  if (!modal.open) {
    focusId = document.activeElement.id;
    modal.showModal();
  }
  modal.scrollTop = 0;
  heading.focus({preventScroll: true});
}

function showCollectible(venue) {
  const ticket = element('div', '', 'ticket');
  const stub = element('div', '', 'stub');
  stub.append(element('span', venue.name), element('span', '✓ Collected'));
  ticket.append(print(venue), stub);
  display('My passport / NFT preview', venue.collectible, ticket,
    element('p', 'Saved in this browser. No transaction was sent.'),
    action('View my passport', passport));
}

function confirmHost(venue, consent) {
  display(venue.name + ' / Host', 'Confirm this visit',
    element('p', 'You’re the host now. Your guest opted in. Did they take part in the activity?'),
    element('p', 'The station identifies your venue. Only staff can confirm the visit.', 'note'),
    action('Confirm & issue preview', () => {
      collected = issuePreview(venues, venue, venue.id, collected, consent);
      try { localStorage.setItem(storageKey, JSON.stringify([...collected])); }
      catch { feedback.textContent = sessionWarning; }
      render();
      showCollectible(venue);
    }), action('Decline', () => modal.close(), 'secondary'));
}

function consentToVisit(venue) {
  display(venue.method + ' / Station found', 'Allow ' + venue.name + ' to issue ' + venue.collectible + '?',
    print(venue),
    element('p', 'In a live collection your wallet and visit would be public. This preview stays on this device.'),
    action('Continue', () => confirmHost(venue, {venue: venue.id, collectible: venue.collectible})),
    action('Decline', () => modal.close(), 'secondary'));
}

function visit(venue) {
  if (collected.has(venue.id)) return showCollectible(venue);
  const {name, activity, id, method, description, instructions} = venue;
  const reader = method === 'NFC' ? 'NFC tap' : 'BLE scan';
  display(name + ' / Visitor', activity, print(venue),
    element('p', description), element('p', instructions, 'note'),
    action('Simulate ' + reader, () => consentToVisit(checkIn(venues, id, 'explore:v1:' + id))));
}

function passport() {
  const items = venues.filter(v => collected.has(v.id)).map(v => {
    const item = action(v.collectible + ' · ' + v.name, () => visit(v), 'entry');
    item.prepend(print(v));
    return item;
  });
  const next = venues.find(v => !collected.has(v.id));
  const progress = element('div', '', 'progress');
  progress.setAttribute('aria-hidden', 'true');
  progress.append(...venues.map(v => element('span', '', collected.has(v.id) ? 'filled' : '')));
  display('My passport', collected.size + ' of ' + venues.length + ' collected',
    progress, ...items, element('p', next ? 'Each stop has a different collectible.' : 'You completed the whole route!'),
    next ? action('Try ' + next.name, () => visit(next)) : action('Back to the route', () => modal.close()),
    ...(items.length ? [action('Reset demo', () => {
      display('My passport', 'Clear all previews?', action('Keep them', passport),
        action('Clear previews', () => {
          collected.clear();
          try { localStorage.removeItem(storageKey); } catch { feedback.textContent = sessionWarning; }
          render();
          modal.close();
        }, 'secondary'));
    }, 'secondary')] : []));
}

function render() {
  $('#count').textContent = collected.size;
  venues.forEach((venue, i) => {
    const saved = collected.has(venue.id);
    const previous = $('#stops').children[i];
    if (previous && previous.dataset.saved === String(saved)) return;
    const card = action('', () => visit(venue), 'card');
    const caption = element('span', '', 'caption');
    caption.append(element('span', '0' + (i + 1) + ' / ' + venue.name, 'label'),
      element('strong', venue.activity), element('span', saved ? 'Collected ✓' : 'Try this stop ↗', 'link'));
    card.id = 'stop-' + venue.id;
    card.dataset.saved = String(saved);
    card.setAttribute('aria-haspopup', 'dialog');
    const frame = element('span', '', 'frame');
    frame.append(print(venue));
    if (saved) {
      const stamp = element('span', '✓', 'stamp');
      stamp.setAttribute('aria-hidden', 'true');
      frame.append(stamp);
    }
    card.append(frame, caption);
    if (previous) previous.replaceWith(card);
    else $('#stops').append(card);
  });
}

try {
  venues = validateCatalog(await (await fetch('venues.json')).json());
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { feedback.textContent = sessionWarning; }
  collected = restore(venues, saved);
  $('#open-passport').onclick = passport;
  render();
  if (location.hash === '#passport') passport();
  const stop = venues.find(v => '#' + v.id === location.hash);
  if (stop) visit(stop);
} catch {
  $('#open-passport').disabled = true;
  feedback.textContent = 'The route could not load. Check your connection and reload.';
}

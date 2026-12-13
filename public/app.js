import { validateCatalog, checkIn, issuePreview, restore } from './passport.js';

const $ = selector => document.querySelector(selector);
const storageKey = 'exploredao.passport.v1';
const modal = $('dialog');
const body = $('#content');
const feedback = $('#feedback');
const sessionWarning = 'Storage is unavailable. Your previews will last until you reload.';
let venues, collected;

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
  if (!modal.open) modal.showModal();
  heading.focus();
}

function visit(venue) {
  const {name, activity, id, method, description, instructions, collectible} = venue;
  const payload = 'explore:v1:' + id;
  const showCollectible = () => display(name + ' / NFT preview', collectible, print(venue),
    element('p', 'Saved in this demo passport. No transaction was sent.'),
    action('View my passport', passport));
  if (collected.has(id)) return showCollectible();

  display(name + ' / Visitor', activity, element('p', description), element('p', instructions),
    action('Simulate ' + (method === 'NFC' ? 'NFC tap' : 'BLE scan'), () => {
      const station = checkIn(venues, id, payload);
      display(station.name + ' / Host', 'Confirm this visit', element('code', payload),
        element('p', 'The station identifies the venue. As the host, confirm the guest took part before issuing “' + collectible + '”.'),
        action('Confirm & issue preview', () => {
          collected = issuePreview(venues, station, id, collected);
          try { localStorage.setItem(storageKey, JSON.stringify([...collected])); }
          catch { feedback.textContent = sessionWarning; }
          render();
          showCollectible();
        }));
    }));
}

function passport() {
  const items = venues.filter(v => collected.has(v.id)).map(v => {
    const item = action(v.collectible + ' · ' + v.name, () => visit(v), 'entry');
    item.prepend(print(v));
    return item;
  });
  const next = venues.find(v => !collected.has(v.id));
  display('My passport', collected.size + ' of ' + venues.length + ' collected',
    ...items, element('p', next ? 'Each stop has a different collectible.' : 'You completed the whole route!'),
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
  $('#stops').replaceChildren(...venues.map((venue, i) => {
    const saved = collected.has(venue.id);
    const card = action('', () => visit(venue), 'card');
    const caption = element('span', '', 'caption');
    caption.append(element('span', '0' + (i + 1) + ' / ' + venue.name, 'label'),
      element('strong', venue.activity), element('span', saved ? 'Collected ✓' : 'Try this stop ↗', 'link'));
    card.append(print(venue), caption);
    return card;
  }));
}

try {
  venues = validateCatalog(await (await fetch('venues.json')).json());
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { feedback.textContent = sessionWarning; }
  collected = restore(venues, saved);
  $('#open-passport').onclick = passport;
  render();
  if (location.hash === "#passport") passport();
} catch {
  $('#open-passport').disabled = true;
  feedback.textContent = 'The route could not load. Check your connection and reload.';
}

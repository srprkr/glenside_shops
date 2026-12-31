import { glensideNow, openStatus, type Hours } from '../lib/hours';

// "Open till 6pm" or "Closed now" for every shop, today's row in each hours
// table, and the hero's "Open right now" list, worked out in the visitor's
// browser from the hours in the page (data-hours). Runs again every
// minute, when someone comes back to the tab, and whenever the editor swaps in
// a fresh copy of a section.

/** At most this many shops in "Open right now". */
const OPEN_NOW_LIMIT = 5;

const MINUTE = 60_000;

function update() {
  const now = new Date();
  const { day } = glensideNow(now);

  for (const status of document.querySelectorAll<HTMLElement>('[data-hours]')) {
    const { open, text } = openStatus(JSON.parse(status.dataset.hours!) as Hours, now);
    status.textContent = text;
    status.classList.toggle('open', open);
    status.classList.toggle('closed', !open);
    status.hidden = false;
  }

  for (const row of document.querySelectorAll('tr[data-day]')) {
    row.classList.toggle('today', row.getAttribute('data-day') === day);
  }

  const box = document.querySelector<HTMLElement>('.open-now');
  const list = box?.querySelector('ul');
  if (!box || !list) return;
  const open = [...document.querySelectorAll<HTMLElement>('.card')].filter((card) =>
    card.querySelector('[data-hours]')?.classList.contains('open'),
  );
  const items = open.slice(0, OPEN_NOW_LIMIT).map((card) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${card.id}`;
    link.textContent = card.dataset.name ?? '';
    const status = document.createElement('span');
    status.className = 'status';
    status.textContent = card.querySelector('[data-hours]')!.textContent!.toLowerCase();
    item.append(link, ' ', status);
    return item;
  });
  if (items.length === 0) {
    const item = document.createElement('li');
    item.textContent = box.dataset.none ?? '';
    items.push(item);
  }
  // Most minutes nothing changes. Leave the list alone then, so a link someone
  // has tabbed to keeps its focus.
  const html = items.map((item) => item.outerHTML).join('');
  if (html !== list.innerHTML) list.replaceChildren(...items);
  box.hidden = false;
}

update();

// Shops open and close while the page is open. Browsers slow or pause timers in
// background tabs, so also catch up when the tab is shown again.
setInterval(update, MINUTE);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) update();
});

// The editor replaces whole sections as someone types. Only new, unfilled
// statuses or a fresh "Open right now" box need it; the update's own changes
// don't, so this can't loop.
new MutationObserver(() => {
  const stale =
    document.querySelector('[data-hours][hidden]') ?? document.querySelector('.open-now[hidden]');
  if (stale) update();
}).observe(document.body, { childList: true, subtree: true });

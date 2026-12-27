// Fills the contents from the headings, and marks the one being read
const list = document.getElementById('contents-list');
const details = document.getElementById('contents-details');
const links = new Map();

function addLink(parent, heading, id) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = `#${id}`;
  link.textContent = heading.textContent;
  item.append(link);
  parent.append(item);
  links.set(heading, { link, item });
  return item;
}

for (const article of document.querySelectorAll('article[id]')) {
  const item = addLink(list, article.querySelector('h1, h2'), article.id);
  const subheadings = article.querySelectorAll('h3[id]');
  if (!subheadings.length) continue;
  const sublist = document.createElement('ul');
  item.append(sublist);
  for (const heading of subheadings) addLink(sublist, heading, heading.id);
}

const headings = [...links.keys()];
let currentHeading = null;

function markCurrent() {
  const isAtEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const heading = isAtEnd ? headings.at(-1) : headings.findLast(candidate => candidate.getBoundingClientRect().top < 120) || headings[0];
  if (heading === currentHeading) return;
  currentHeading = heading;
  for (const { link, item } of links.values()) {
    link.removeAttribute('aria-current');
    item.classList.remove('is-open');
  }
  const { link, item } = links.get(heading);
  link.setAttribute('aria-current', 'true');
  (item.parentElement === list ? item : item.parentElement.parentElement).classList.add('is-open');
  // Only the contents scroll, never the page
  const contents = document.querySelector('.contents');
  if (getComputedStyle(contents).position !== 'fixed') return;
  const { top, bottom } = link.getBoundingClientRect();
  if (top < 60 || bottom > window.innerHeight - 40) contents.scrollTop += top - window.innerHeight / 3;
}

// On a small screen the contents fold up
const narrowScreen = window.matchMedia('(max-width: 900px)');
const fitScreen = () => { details.open = !narrowScreen.matches; };
narrowScreen.addEventListener('change', fitScreen);
list.addEventListener('click', event => { if (event.target.closest('a') && narrowScreen.matches) details.open = false; });
window.addEventListener('scroll', markCurrent, { passive: true });
window.addEventListener('resize', markCurrent);
fitScreen();
markCurrent();

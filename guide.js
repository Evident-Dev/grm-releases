// The light and dark button. Without a click, the page follows the system.
const page = document.documentElement;
document.getElementById('theme-button').addEventListener('click', () => {
  page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', page.dataset.theme); } catch { /* storage can be turned off */ }
});

// The Download popup closes after a pick, a click elsewhere or Escape
const download = document.getElementById('download');
document.addEventListener('click', event => { if (!event.target.closest('.download-button')) download.open = false; });
document.addEventListener('keydown', event => { if (event.key === 'Escape') download.open = false; });

// Points the downloads at the newest release
async function findNewestDownloads() {
  const response = await fetch('https://api.github.com/repos/Evident-Dev/grm-releases/releases/latest');
  if (!response.ok) return;
  const { assets } = await response.json();
  for (const link of download.querySelectorAll('a')) {
    const file = assets.find(({ name }) => name.endsWith(link.dataset.fileEnding));
    if (file) link.href = file.browser_download_url;
  }
}
findNewestDownloads().catch(() => { /* offline, so the links stay as they are */ });

// Marks the heading being read in the contents
const contents = document.querySelector('.contents');
const links = [...contents.querySelectorAll('.is-open li a')];
const headings = links.map(link => document.getElementById(link.hash.slice(1)));

function markCurrent() {
  const isAtEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= page.scrollHeight - 2;
  const current = isAtEnd ? headings.length - 1 : headings.findLastIndex(heading => heading.getBoundingClientRect().top < 120);
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  scrollContentsTo(links[current]);
}

// Only the contents scroll, never the page
function scrollContentsTo(link) {
  if (!link || contents.scrollHeight <= contents.clientHeight) return;
  const { top, bottom } = contents.getBoundingClientRect();
  const place = link.getBoundingClientRect();
  if (place.top < top || place.bottom > bottom) contents.scrollTop += place.top - top - contents.clientHeight / 2;
}

// On a small screen the contents fold up
const details = document.getElementById('contents-details');
const narrowScreen = window.matchMedia('(max-width: 900px)');
const fitScreen = () => { details.open = !narrowScreen.matches; };
narrowScreen.addEventListener('change', fitScreen);
details.addEventListener('click', event => { if (event.target.closest('a') && narrowScreen.matches) details.open = false; });
window.addEventListener('scroll', markCurrent, { passive: true });
window.addEventListener('resize', markCurrent);
fitScreen();
scrollContentsTo(contents.querySelector('[aria-current="page"]'));
markCurrent();

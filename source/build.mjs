// Builds the guide's pages from source/pages. Run it with: node source/build.mjs
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
// Used until guide.js has looked up the newest release
const downloadFolder = 'https://github.com/Evident-Dev/grm-releases/releases/download/v0.2.46';

// These show in the contents only while one of them, or the page they belong to, is open
const tabNames = ['issues', 'pull-requests', 'actions', 'projects', 'wiki', 'repository-settings', 'other-tabs'];

// In the order they're read
const names = [
  'index', 'signing-in', 'repositories', 'repository-window', 'changes-and-commits', 'undo', 'push-and-pull', 'branches', 'graph-and-history',
  'conflicts', 'stashes', 'fixing-history', 'tags-remotes-folders', 'git-flow', 'github-and-forgejo', ...tabNames, 'preferences', 'keyboard-shortcuts', 'help'
];

const read = path => fs.readFileSync(new URL(path, root), 'utf8');

// Changes the address when the file changes, so browsers never pair a new page with an old saved file
const versioned = path => `${path}?version=${createHash('sha256').update(read(path).replaceAll('\r\n', '\n')).digest('hex').slice(0, 10)}`;
const styleAddress = versioned('style.css');
const themeAddress = versioned('theme.js');
const guideAddress = versioned('guide.js');

const pages = names.map(name => {
  const html = read(`source/pages/${name}.html`);
  return {
    name, html, title: /<h1>(.*?)<\/h1>/.exec(html)[1],
    headings: [...html.matchAll(/<h3 id="([^"]+)">(.*?)<\/h3>/g)].map(([, id, text]) => ({ id, text }))
  };
});

// Which page each heading is on, so links between pages can use only its name
const pageOf = new Map(pages.flatMap(page => page.headings.map(({ id }) => [id, page.name])));
const missingLinks = [];

function pictureHtml(name, description, isFirst) {
  const picture = fs.readFileSync(new URL(`images/${name}.png`, root));
  const [width, height] = [picture.readUInt32BE(16), picture.readUInt32BE(20)];
  // Whole windows are 1360 wide. The closer ones are taken larger, to stay sharp.
  const shownWidth = width === 1360 ? width : Math.round(width / 1.25);
  return `<figure><a href="images/${name}.png"><img src="images/${name}.png" width="${width}" height="${height}" style="width:min(100%, ${shownWidth}px)" ${isFirst ? '' : 'loading="lazy" '}alt="${description}"></a></figure>`;
}

function contentHtml({ name, html }) {
  let pictureCount = 0;
  return html
    .replace(/<!-- picture: (\S+) \| (.*?) -->/g, (match, picture, description) => pictureHtml(picture, description, pictureCount++ === 0))
    .replace(/href="#([^"]+)"/g, (match, id) => {
      if (!pageOf.has(id)) missingLinks.push(`${name}: ${id}`);
      return pageOf.get(id) === name ? match : `href="${pageOf.get(id)}.html#${id}"`;
    });
}

function contentsHtml(current) {
  const isShowingTabs = ['github-and-forgejo', ...tabNames].includes(current.name);
  return pages.filter(({ name }) => isShowingTabs || !tabNames.includes(name)).map(({ name, title, headings }) => {
    const tabClass = tabNames.includes(name) ? 'is-tab' : '';
    if (name !== current.name) return `<li${tabClass && ` class="${tabClass}"`}><a href="${name}.html">${title}</a></li>`;
    const list = headings.length ? `<ul>${headings.map(({ id, text }) => `<li><a href="#${id}">${text}</a></li>`).join('')}</ul>` : '';
    return `<li class="is-open${tabClass && ` ${tabClass}`}"><a href="${name}.html" aria-current="page">${title}</a>${list}</li>`;
  }).join('\n      ');
}

function stepsHtml(index) {
  const link = (page, label, className) => page ? `<a class="${className}" href="${page.name}.html"><small>${label}</small>${page.title}</a>` : '<span></span>';
  return `<nav class="steps" aria-label="Pages">${link(pages[index - 1], 'Back', 'step')}${link(pages[index + 1], 'Next', 'step is-next')}</nav>`;
}

pages.forEach((page, index) => {
  fs.writeFileSync(new URL(`${page.name}.html`, root), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${index ? `${page.title} · ` : ''}GRM User Guide</title>
<meta name="description" content="How to install and use GRM, a free desktop git client.">
<link rel="icon" href="images/icon.png">
<script src="${themeAddress}"></script>
<link rel="stylesheet" href="${styleAddress}">
</head>
<body>
<aside class="side">
  <a class="brand" href="index.html"><img src="images/icon.png" alt="" width="28" height="28">GRM User Guide</a>
  <nav class="contents" aria-label="Contents">
    <details id="contents-details" open><summary>Contents</summary><ul>
      ${contentsHtml(page)}
    </ul></details>
  </nav>
  <div class="side-buttons">
    <button type="button" class="theme-button" id="theme-button" aria-label="Switch between light and dark" title="Switch between light and dark">
      <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>
      <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>
    </button>
    <details class="download" id="download">
      <summary class="download-button">Download</summary>
      <div class="download-menu">
        <a href="${downloadFolder}/GRM-Setup-0.2.41.exe" data-file-ending=".exe">Windows</a>
        <a href="${downloadFolder}/GRM-0.2.41.AppImage" data-file-ending=".AppImage">Linux</a>
      </div>
    </details>
  </div>
</aside>
<main>
<article>
${contentHtml(page)}</article>
${stepsHtml(index)}
</main>
<script src="${guideAddress}"></script>
</body>
</html>
`);
});

if (missingLinks.length) throw new Error(`Links to headings that don't exist: ${missingLinks.join(', ')}`);
console.log(`Built ${pages.length} pages in ${fileURLToPath(root)}`);

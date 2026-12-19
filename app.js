const BUILD_NOTES = [
  {
    slug: 'spine-l2d-caching',
    topic: 'nikke-tracker',
    date: '2026-12-11',
    dateLabel: '11 Dec 2026',
    readTime: '4 min read',
    title: 'Caching 207 Spine L2D portraits on demand in Node',
    excerpt:
      'I bundled 12 Spine models inside the repo and taught server.js to fetch the other 195 from Nikke-db on first open, with a 25 MB cap and a 5-minute negative cache.',
    dek:
      'Checking 207 animated Spine models into git would bloat the repository. Fetching them on demand in server.js keeps the checkout small while portraits still load cleanly offline after the first visit.',
    sections: [
      {
        heading: 'Keeping the repository small',
        paragraphs: [
          'Every character in my NIKKE catalog has an animated Spine model, 207 in total. Only 12 models live in the repository itself (Alice, Drake, Liter, Modernia, and eight others I open often). The rest sit in the community Nikke-db repository on GitHub.',
          'Each character entry in ui/l2d-manifest.json maps a character ID to its model ID, asset revision, and whether it needs the bundled Spine 4.0 or 4.1 runtime. When I open a Build record page, the browser asks my local Node server for the .skel, .atlas, and .png files.'
        ]
      },
      {
        heading: 'Guardrails in server.js',
        paragraphs: [
          'I did not want the proxy endpoint turning into an open file fetcher. Before touching the network, server.js validates the filename against the manifest regex, checks .cache/l2d/ on disk, and refuses any upstream file larger than 25 MB.',
          'If Nikke-db returns 404 for a file, l2dNotFoundCache records that miss for five minutes so switching tabs does not hammer GitHub.'
        ],
        code: {
          file: 'server.js',
          content: `const MAX_L2D_ASSET_BYTES = 25 * 1024 * 1024;
const L2D_NOT_FOUND_TTL_MS = 5 * 60 * 1000;
const l2dNotFoundCache = new Map();

function isAllowedManifestL2dFilename(model, filename) {
  if (!isValidL2dFilename(model, filename)) return false;
  return new RegExp(\`^\${model}_00(?:_\\\\d+)?\\\\.(?:skel|atlas|png)$\`).test(filename);
}`
        }
      },
      {
        heading: 'Fallback stills for 17 characters',
        paragraphs: [
          'Seventeen catalog characters have no static portrait image upstream. For those, npm run sync:posters opens each Spine model in headless Chromium, captures a full-body still and a card crop, and writes the paths into ui/poster-manifest.json.',
          'If a user turns off motion or the OS requests reduced motion, the Build record page skips the Spine player and shows the still image instead.'
        ]
      }
    ]
  },
  {
    slug: 'persistent-discord-polls',
    topic: 'seven',
    date: '2026-11-24',
    dateLabel: '24 Nov 2026',
    readTime: '3 min read',
    title: 'Keeping Discord poll buttons alive across bot restarts',
    excerpt:
      'Storing polls in polls.db and re-registering each PollView during startup means old vote buttons still work after I run ,boot or restart the process.',
    dek:
      'Discord buttons stop responding after a bot restarts unless the client reattaches a persistent view for every open message. Here is how seven handles that with SQLite and Components V2.',
    sections: [
      {
        heading: 'One SQLite file per feature',
        paragraphs: [
          'seven runs as a single Python 3.14 process with no external database. It creates three small SQLite files next to bot.py: afk.db for AFK notes, settings.db for the per-server joke filter, and polls.db for polls and votes.',
          'When someone runs ,poll question | opt1 | opt2, utils/poll_store.py writes the message ID, channel ID, options, and votes to polls.db. Each vote button gets a stable custom_id tied to that poll and option index.'
        ]
      },
      {
        heading: 'Reconnecting views on boot',
        paragraphs: [
          'When cogs/gen.py loads, it reads every active poll from polls.db and calls bot.add_view(PollView(...)) before Discord delivers button interactions. Even if I switch tokens with ,boot or restart the machine, old poll buttons still register votes and update counts.',
          'Every card reply in the bot goes through build_view() in utils/views.py, which builds a Discord Components V2 LayoutView with one Container instead of the older embed layout.'
        ],
        code: {
          file: 'utils/views.py',
          content: `container = discord.ui.Container(accent_colour=accent_colour)
container.add_item(discord.ui.TextDisplay(rendered_title))
if thumbnail_url and description:
    container.add_item(
        discord.ui.Section(
            discord.ui.TextDisplay(description),
            accessory=discord.ui.Thumbnail(thumbnail_url),
        )
    )
view = discord.ui.LayoutView()
view.add_item(container)`
        }
      }
    ]
  },
  {
    slug: 'shorthair-without-home-manager',
    topic: 'shorthair',
    date: '2026-10-18',
    dateLabel: '18 Oct 2026',
    readTime: '4 min read',
    title: 'Why shorthair uses a Nix flake without Home Manager',
    excerpt:
      'NixOS owns the kernel, services, and five pinned packages, while plain files in dotfiles/ link into ~/.config so niri and matugen edits take effect immediately.',
    dek:
      'I wanted reproducible system rebuilds on my laptop without waiting on nixos-rebuild every time I tweak a niri keybind or a Quickshell widget.',
    sections: [
      {
        heading: 'Splitting system state from app configs',
        paragraphs: [
          'My laptop, shorthair, runs NixOS 26.05 from one flake.nix. configuration.nix imports seven focused modules: laptop.nix, desktop.nix, packages.nix, helium.nix, airpods.nix, update-check.nix, and nixcord.nix.',
          'Five packages that nixpkgs lacks or ships late live as hand-pinned derivations under pkgs/: helium, drift, flow, kunai, and airpods-battery. Running nix build .#helium builds a single pin without touching the rest of the system.'
        ]
      },
      {
        heading: 'Plain symlinks for fast iteration',
        paragraphs: [
          'Everything in dotfiles/ (niri, Quickshell, matugen, kitty, waybar, and helper scripts) stays outside Nix. link-dotfiles.sh symlinks each directory into ~/.config and renames any existing file instead of deleting it.',
          'When I pick a new wallpaper, matugen writes fresh color files for kitty, fuzzel, niri, and Quickshell on disk. Keeping those files writable outside /nix/store avoids fighting read-only store symlinks.'
        ],
        code: {
          file: 'modules/update-check.nix',
          content: `systemd.user.timers.update-check = {
  wantedBy = [ "timers.target" ];
  timerConfig = {
    OnCalendar = "daily";
    Persistent = true;
  };
};`
        }
      }
    ]
  },
  {
    slug: 'hot-reloading-utils-with-jishaku',
    topic: 'seven',
    date: '2026-09-29',
    dateLabel: '29 Sep 2026',
    readTime: '2 min read',
    title: 'Hot-reloading utils/ when Jishaku reloads a cog',
    excerpt:
      'A five-line override in Bot.load_extension() clears cached utils modules from sys.modules so ,jsk reload cogs.gen picks up views.py edits live.',
    dek:
      'Reloading a discord.py cog does not reload helper modules it imports. Clearing utils from sys.modules inside load_extension() fixed that in five lines.',
    sections: [
      {
        heading: 'Why cog reloads missed helper edits',
        paragraphs: [
          'When I tweak card spacing in utils/views.py or HTTP timeouts in utils/http.py, running ,jsk reload cogs.gen reloads the cog file, but Python still serves the old utils module from sys.modules.',
          'Before fixing this, I had to restart the whole bot process and drop active gateway state just to test a one-line formatting tweak.'
        ]
      },
      {
        heading: 'Evicting utils before super().load_extension',
        paragraphs: [
          'Because Jishaku routes cog reloads through Bot.load_extension(), intercepting any name starting with cogs. catches both startup loads and live reloads.'
        ],
        code: {
          file: 'bot.py',
          content: `async def load_extension(self, name: str) -> None:
    if name.startswith("cogs."):
        for mod in [m for m in sys.modules if m == "utils" or m.startswith("utils.")]:
            del sys.modules[mod]
    await super().load_extension(name)`
        }
      }
    ]
  },
  {
    slug: 'safe-catalog-updates-localstorage',
    topic: 'nikke-tracker',
    date: '2026-08-14',
    dateLabel: '14 Aug 2026',
    readTime: '3 min read',
    title: 'Updating a 207-character catalog without touching localStorage',
    excerpt:
      'Background NKAS fetches write to gitignored catalog.local.json, refuse any diff that deletes an existing character ID, and swap in open tabs via SHA-256 checks.',
    dek:
      'Game rosters grow every couple of weeks. I wanted automatic character updates without dirtying git or risking my saved builds in localStorage.',
    sections: [
      {
        heading: 'Separating tracked and live catalogs',
        paragraphs: [
          'When npm start runs, server.js downloads fresh character data from NKAS in the background and writes it to catalog.local.json, which git ignores. The tracked catalog.json only changes when I review a pull request.',
          'If a broken upstream response would remove any character ID that already exists, the updater rejects the file and keeps the last valid catalog.'
        ]
      },
      {
        heading: 'Hot-swapping in open browser tabs',
        paragraphs: [
          'server.js hashes the active catalog body with SHA-256. Open browser tabs poll once a minute and load the new catalog in memory when the fingerprint changes, without reloading the page or touching nikke-command-center-v1 in localStorage.'
        ],
        code: {
          file: 'server.js',
          content: `const fingerprint = body => createHash('sha256').update(body).digest('hex');

async function activeCatalogPath() {
  try {
    if ((await stat(localCatalogPath)).isFile()) return localCatalogPath;
  } catch {}
  return bundledCatalogPath;
}`
        }
      }
    ]
  },
  {
    slug: 'matugen-wallpaper-theming',
    topic: 'shorthair',
    date: '2026-07-22',
    dateLabel: '22 Jul 2026',
    readTime: '3 min read',
    title: 'Rewriting kitty, niri, and Quickshell colors from one wallpaper',
    excerpt:
      'Picking an image from ~/wallpapers runs awww to draw the background and matugen to rewrite color files for seven desktop apps in one step.',
    dek:
      'Instead of editing seven config files whenever I change my wallpaper, matugen generates a palette from the image and updates every themed program on shorthair.',
    sections: [
      {
        heading: 'One command from wallpaper to palette',
        paragraphs: [
          'My wallpapers live in ~/wallpapers. At login, niri starts awww-daemon and runs wallpaper-menu restore so the last image comes back right away.',
          'When I pick a new image through the Quickshell picker, matugen reads the file, sets it through awww, and writes matching color configs for kitty, fuzzel, waybar, swaylock, niri focus rings, Quickshell widgets, and drift.'
        ]
      },
      {
        heading: 'Why writable dotfiles matter here',
        paragraphs: [
          'Because those generated theme files live under ~/.config via link-dotfiles.sh instead of read-only /nix/store paths, matugen writes them in place and each running app reloads its colors without a rebuild.'
        ],
        code: {
          file: 'dotfiles/niri/config.kdl',
          content: `spawn-at-startup "awww-daemon"
spawn-at-startup "wallpaper-menu" "restore"`
        }
      }
    ]
  }
];

const homeView = document.getElementById('home-view');
const articleView = document.getElementById('article-view');
const notesListEl = document.getElementById('notes-list');
const notesCountEl = document.getElementById('notes-count');
const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
const navLinks = Array.from(document.querySelectorAll('.nav-link[data-nav]'));

const articleBackBtn = document.getElementById('article-back');
const articleCrumbEl = document.getElementById('article-crumb');
const articleMetaEl = document.getElementById('article-meta');
const articleTitleEl = document.getElementById('article-title');
const articleDekEl = document.getElementById('article-dek');
const articleBodyEl = document.getElementById('article-body');
const articlePagerEl = document.getElementById('article-pager');

const lightboxEl = document.getElementById('lightbox');
const lightboxOpenBtn = document.getElementById('open-nikke-lightbox');
const lightboxCloseBtn = document.getElementById('lightbox-close');

let currentFilter = 'all';

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function renderNotesList() {
  const filtered =
    currentFilter === 'all'
      ? BUILD_NOTES
      : BUILD_NOTES.filter((note) => note.topic === currentFilter);

  notesCountEl.textContent =
    filtered.length === 1 ? '1 entry' : `${filtered.length} entries`;

  notesListEl.innerHTML = filtered
    .map(
      (note) => `
      <li class="note-item">
        <button type="button" class="note-trigger" data-open-note="${note.slug}">
          <div class="note-meta">
            <span class="note-tag" data-topic="${note.topic}">${note.topic}</span>
            <time datetime="${note.date}">${note.dateLabel}</time>
            <span>${note.readTime}</span>
          </div>
          <h3 class="note-title">${escapeHtml(note.title)}</h3>
          <p class="note-excerpt">${escapeHtml(note.excerpt)}</p>
          <span class="note-readmore">Read note &rarr;</span>
        </button>
      </li>`
    )
    .join('');
}

function openNote(slug, pushHash = true) {
  const idx = BUILD_NOTES.findIndex((n) => n.slug === slug);
  if (idx === -1) {
    showHome(false);
    return;
  }

  const note = BUILD_NOTES[idx];
  if (pushHash) {
    history.pushState(null, '', `#note/${note.slug}`);
  }

  homeView.hidden = true;
  articleView.hidden = false;
  document.title = `${note.title} | seven.is-a.dev`;

  articleCrumbEl.textContent = `notes / ${note.topic}`;
  articleMetaEl.innerHTML = `
    <span class="note-tag" data-topic="${note.topic}">${note.topic}</span>
    <time datetime="${note.date}">${note.dateLabel}</time>
    <span>${note.readTime}</span>
  `;
  articleTitleEl.textContent = note.title;
  articleDekEl.textContent = note.dek;

  articleBodyEl.innerHTML = note.sections
    .map((sec) => {
      const paragraphs = sec.paragraphs
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');
      const codeBlock = sec.code
        ? `
        <div class="article-code">
          <div class="article-code-head">
            <span>${escapeHtml(sec.code.file)}</span>
            <button type="button" class="copy-code-btn" data-copy-code>Copy</button>
          </div>
          <pre><code>${escapeHtml(sec.code.content)}</code></pre>
        </div>`
        : '';
      return `<h2>${escapeHtml(sec.heading)}</h2>${paragraphs}${codeBlock}`;
    })
    .join('');

  const prev = BUILD_NOTES[idx - 1] || null;
  const next = BUILD_NOTES[idx + 1] || null;
  articlePagerEl.innerHTML = `
    ${
      prev
        ? `<button type="button" class="pager-btn" data-open-note="${prev.slug}">
            <span class="pager-dir">&larr; Newer note</span>
            <span class="pager-title">${escapeHtml(prev.title)}</span>
          </button>`
        : '<div></div>'
    }
    ${
      next
        ? `<button type="button" class="pager-btn is-next" data-open-note="${next.slug}">
            <span class="pager-dir">Older note &rarr;</span>
            <span class="pager-title">${escapeHtml(next.title)}</span>
          </button>`
        : '<div></div>'
    }
  `;

  navLinks.forEach((link) => {
    link.classList.toggle('is-active', link.dataset.nav === 'notes');
  });

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showHome(pushHash = true, scrollTargetId = null) {
  homeView.hidden = false;
  articleView.hidden = true;
  document.title = 'seven.is-a.dev | Amelia';

  if (pushHash) {
    history.pushState(null, '', scrollTargetId ? `#${scrollTargetId}` : '#/');
  }

  navLinks.forEach((link) => {
    link.classList.toggle('is-active', scrollTargetId && link.dataset.nav === scrollTargetId);
  });

  if (scrollTargetId) {
    const target = document.getElementById(scrollTargetId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function syncFromHash() {
  const hash = window.location.hash || '';
  if (hash === '#main-content') {
    return;
  }
  if (hash.startsWith('#note/')) {
    const slug = hash.slice('#note/'.length);
    openNote(slug, false);
    return;
  }
  if (hash === '#notes' || hash === '#projects') {
    showHome(false, hash.slice(1));
    return;
  }
  showHome(false);
}

function setFilter(nextFilter) {
  currentFilter = nextFilter || 'all';
  filterBtns.forEach((b) => {
    const active = (b.dataset.filter || 'all') === currentFilter;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  renderNotesList();
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    setFilter(btn.dataset.filter || 'all');
  });
});

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
}

document.addEventListener('click', (event) => {
  const openBtn = event.target.closest('[data-open-note]');
  if (openBtn) {
    openNote(openBtn.dataset.openNote, true);
    return;
  }

  const copyBtn = event.target.closest('[data-copy-code]');
  if (copyBtn) {
    const codeEl = copyBtn.closest('.article-code')?.querySelector('code');
    if (codeEl) {
      copyText(codeEl.textContent || '').then((copied) => {
        copyBtn.textContent = copied ? 'Copied' : 'Copy failed';
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1400);
      });
    }
  }
});

articleBackBtn.addEventListener('click', () => {
  setFilter('all');
  showHome(true, 'notes');
});

document.getElementById('brand-home').addEventListener('click', (e) => {
  e.preventDefault();
  showHome(true);
});

navLinks.forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = link.dataset.nav;
    showHome(true, target);
  });
});

const pageLandmarks = Array.from(document.querySelectorAll('body > header, body > main, body > footer'));

function openLightbox() {
  lightboxEl.hidden = false;
  document.body.style.overflow = 'hidden';
  pageLandmarks.forEach((el) => {
    el.inert = true;
  });
  lightboxCloseBtn.focus();
}

function closeLightbox() {
  lightboxEl.hidden = true;
  document.body.style.overflow = '';
  pageLandmarks.forEach((el) => {
    el.inert = false;
  });
  lightboxOpenBtn.focus();
}

lightboxOpenBtn.addEventListener('click', openLightbox);
lightboxCloseBtn.addEventListener('click', closeLightbox);
lightboxEl.addEventListener('click', (e) => {
  if (e.target === lightboxEl) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (!lightboxEl.hidden && e.key === 'Tab') {
    e.preventDefault();
    lightboxCloseBtn.focus();
    return;
  }
  if (e.key === 'Escape') {
    if (!lightboxEl.hidden) {
      closeLightbox();
    } else if (!articleView.hidden) {
      showHome(true);
    }
  }
});

window.addEventListener('hashchange', syncFromHash);

renderNotesList();
syncFromHash();

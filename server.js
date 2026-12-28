import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname);
const FALLBACK_404 = path.join(ROOT_DIR, '404.html');

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/metadata.json',
  '/cname',
]);

const BLOCKED_PREFIXES = ['/_notes/', '/node_modules/'];

const PREVIEW_ROUTES = [
  { label: 'Home', href: '/' },
  { label: 'Lombada', href: '/lombada/' },
  { label: 'Resolução', href: '/resolucao/' },
  { label: 'Sepreim', href: '/sepreim/' },
];

app.disable('x-powered-by');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sendNotFound(res) {
  res.status(404);
  if (fs.existsSync(FALLBACK_404)) {
    res.sendFile(FALLBACK_404, (err) => {
      if (err && !res.headersSent) {
        res.type('text/plain').send('404 Not Found');
      }
    });
  } else {
    res.type('text/plain').send('404 Not Found');
  }
}

function isBlockedPath(reqPath) {
  const lower = reqPath.toLowerCase();
  if (BLOCKED_FILES.has(lower)) return true;
  if (BLOCKED_PREFIXES.some((prefix) => lower === prefix.slice(0, -1) || lower.startsWith(prefix))) {
    return true;
  }
  const segments = reqPath.split('/').filter(Boolean);
  return segments.some((part) => part.startsWith('.'));
}

function getActiveRoute(reqPath) {
  const normalized = reqPath.toLowerCase();
  if (normalized === '/' || normalized === '/index.html') return '/';
  if (normalized.startsWith('/lombada')) return '/lombada/';
  if (normalized.startsWith('/resolucao')) return '/resolucao/';
  if (normalized.startsWith('/sepreim')) return '/sepreim/';
  return '';
}

function buildPreviewStyle() {
  return `
<style id="aistudio-preview-style">
  html {
    scroll-padding-top: 40px;
  }
  body {
    padding-top: 40px !important;
    transition: padding-top 0.18s ease;
  }
  body.aistudio-preview-collapsed {
    padding-top: 0 !important;
  }
  #aistudio-preview-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 40px;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
    background: rgba(10, 10, 10, 0.92);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid #262626;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 12px;
    line-height: 1;
    box-sizing: border-box;
    color: #ededed;
  }
  #aistudio-preview-bar * {
    box-sizing: border-box;
  }
  #aistudio-preview-bar .ais-nav {
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  #aistudio-preview-bar .ais-nav::-webkit-scrollbar {
    display: none;
  }
  #aistudio-preview-bar .ais-label {
    color: #525252;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    margin-right: 8px;
    user-select: none;
    white-space: nowrap;
  }
  #aistudio-preview-bar a.ais-link {
    display: inline-flex;
    align-items: center;
    padding: 6px 10px;
    border-radius: 8px;
    color: #a3a3a3;
    text-decoration: none;
    font-weight: 500;
    white-space: nowrap;
    transition: background-color 0.15s ease, color 0.15s ease;
  }
  #aistudio-preview-bar a.ais-link:hover {
    background: #1a1a1a;
    color: #ededed;
  }
  #aistudio-preview-bar a.ais-link.is-active {
    background: #262626;
    color: #ffffff;
    font-weight: 600;
  }
  #aistudio-preview-bar .ais-toggle {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 9px;
    border-radius: 8px;
    border: 1px solid #262626;
    background: #141414;
    color: #a3a3a3;
    font-family: inherit;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  }
  #aistudio-preview-bar .ais-toggle:hover {
    background: #1f1f1f;
    border-color: #3a3a3a;
    color: #ffffff;
  }
  #aistudio-preview-restore {
    position: fixed;
    top: 10px;
    right: 12px;
    z-index: 2147483647;
    display: none;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid #262626;
    background: rgba(10, 10, 10, 0.88);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    color: #d4d4d4;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  }
  #aistudio-preview-restore:hover {
    background: #1f1f1f;
    border-color: #404040;
    color: #ffffff;
  }
  body.aistudio-preview-collapsed #aistudio-preview-bar {
    display: none;
  }
  body.aistudio-preview-collapsed #aistudio-preview-restore {
    display: inline-flex;
  }
  @media print {
    body {
      padding-top: 0 !important;
    }
    #aistudio-preview-bar,
    #aistudio-preview-restore {
      display: none !important;
    }
  }
</style>`;
}

function buildPreviewBar(activeRoute) {
  const links = PREVIEW_ROUTES.map((route) => {
    const activeClass = route.href === activeRoute ? ' is-active' : '';
    const currentAttr = route.href === activeRoute ? ' aria-current="page"' : '';
    return `<a class="ais-link${activeClass}" href="${escapeHtml(route.href)}"${currentAttr}>${escapeHtml(route.label)}</a>`;
  }).join('');

  return `
<nav id="aistudio-preview-bar" aria-label="Navegação de preview">
  <div class="ais-nav">
    <span class="ais-label">Preview</span>
    ${links}
  </div>
  <button type="button" class="ais-toggle" id="aistudio-preview-hide" title="Ocultar barra de preview">Ocultar</button>
</nav>
<button type="button" id="aistudio-preview-restore" title="Mostrar barra de preview">Preview</button>
<script id="aistudio-preview-script">
  (function () {
    var KEY = 'aistudio_preview_bar_collapsed';
    function apply(collapsed) {
      document.body.classList.toggle('aistudio-preview-collapsed', collapsed);
    }
    try {
      apply(sessionStorage.getItem(KEY) === '1');
    } catch (e) {}
    var hideBtn = document.getElementById('aistudio-preview-hide');
    var showBtn = document.getElementById('aistudio-preview-restore');
    if (hideBtn) {
      hideBtn.addEventListener('click', function () {
        apply(true);
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
        window.dispatchEvent(new Event('resize'));
      });
    }
    if (showBtn) {
      showBtn.addEventListener('click', function () {
        apply(false);
        try { sessionStorage.setItem(KEY, '0'); } catch (e) {}
        window.dispatchEvent(new Event('resize'));
      });
    }
  })();
</script>`;
}

function injectPreviewBar(html, reqPath) {
  const activeRoute = getActiveRoute(reqPath);
  const styleSnippet = buildPreviewStyle();
  const barSnippet = buildPreviewBar(activeRoute);

  let output = html;
  if (/<\/head>/i.test(output)) {
    output = output.replace(/<\/head>/i, `${styleSnippet}\n</head>`);
  } else {
    output = `${styleSnippet}\n${output}`;
  }

  if (/<\/body>/i.test(output)) {
    output = output.replace(/<\/body>/i, `${barSnippet}\n</body>`);
  } else {
    output = `${output}\n${barSnippet}`;
  }

  return output;
}

// Bloqueia dotfiles, arquivos de configuração e pastas internas.
app.use((req, res, next) => {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return sendNotFound(res);
  }

  if (decodedPath.includes('\0') || isBlockedPath(decodedPath)) {
    return sendNotFound(res);
  }

  req.safeDecodedPath = decodedPath;
  next();
});

// Intercepta requisições HTML para injetar a barra de preview em memória sem alterar os arquivos.
app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  if (req.query.preview === '0') {
    return next();
  }

  const decodedPath = req.safeDecodedPath;
  const resolved = path.resolve(ROOT_DIR, `.${decodedPath}`);
  if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR + path.sep)) {
    return sendNotFound(res);
  }

  try {
    const stat = await fs.promises.stat(resolved);
    if (stat.isDirectory()) {
      if (!decodedPath.endsWith('/')) {
        const search = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
        return res.redirect(302, `${decodedPath}/${search}`);
      }
      const indexFile = path.join(resolved, 'index.html');
      const html = await fs.promises.readFile(indexFile, 'utf8');
      res.setHeader('Cache-Control', 'no-store');
      res.type('html');
      return res.send(req.method === 'HEAD' ? '' : injectPreviewBar(html, decodedPath));
    }

    if (stat.isFile() && path.extname(resolved).toLowerCase() === '.html') {
      const html = await fs.promises.readFile(resolved, 'utf8');
      res.setHeader('Cache-Control', 'no-store');
      res.type('html');
      return res.send(req.method === 'HEAD' ? '' : injectPreviewBar(html, decodedPath));
    }
  } catch {
    // Segue para express.static (que trata extensões .html ou cai no 404).
  }

  next();
});

app.use(
  express.static(ROOT_DIR, {
    dotfiles: 'ignore',
    extensions: ['html'],
    index: ['index.html'],
    fallthrough: true,
  })
);

app.use((req, res) => {
  sendNotFound(res);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Preview server listening on http://0.0.0.0:${PORT} (serving ${ROOT_DIR})`);
});
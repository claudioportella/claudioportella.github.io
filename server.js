import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Isola a entrega a uma pasta dedicada (ex.: public/ ou dist/), evitando expor o código-fonte.
const PUBLIC_DIR = path.resolve(__dirname, process.env.PUBLIC_DIR || 'public');
const FALLBACK_404 = path.join(PUBLIC_DIR, '404.html');

app.disable('x-powered-by');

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

// Bloqueia explicitamente dotfiles e segmentos internos antes do static.
app.use((req, res, next) => {
  const segments = req.path.split('/').filter(Boolean);
  if (segments.some((part) => part.startsWith('.'))) {
    return sendNotFound(res);
  }
  next();
});

app.use(
  express.static(PUBLIC_DIR, {
    dotfiles: 'ignore',
    extensions: ['html'],
    index: ['index.html'],
    fallthrough: true,
  })
);

app.use((req, res) => {
  sendNotFound(res);
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server listening on http://127.0.0.1:${PORT} (serving ${PUBLIC_DIR})`);
});
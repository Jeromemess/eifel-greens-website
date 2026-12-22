const express = require('express');
const path = require('path');
const app = express();
const root = __dirname;

// Nur diese Ordner und Dateien sind öffentlich. Alles andere (Konzept, Backups, Quellcode) bleibt intern.
const DAY = 24 * 60 * 60 * 1000;
app.use('/images/web', express.static(path.join(root, 'images', 'web'), { maxAge: 7 * DAY }));
app.use('/images', express.static(path.join(root, 'images'), { maxAge: DAY }));
app.use('/css', express.static(path.join(root, 'css')));
app.use('/js', express.static(path.join(root, 'js')));

const page = name => (req, res) => res.sendFile(path.join(root, name));
app.get('/', page('index.html'));
app.get('/robots.txt', page('robots.txt'));
app.get('/sitemap.xml', page('sitemap.xml'));
app.get('/favicon.ico', page('images/web/favicon-48.png'));

const PAGES = ['index', 'microgreens', 'gastronomie', 'mixes', 'was-sind-microgreens', 'eifelgemuese',
  'ueber-uns', 'kontakt', 'impressum', 'datenschutz', 'agb'];
PAGES.forEach(p => app.get(['/' + p, '/' + p + '.html'], page(p + '.html')));

app.post('/api/kontakt', express.json({ limit: '20kb' }), require('./kontakt-mail'));

app.use((req, res) => res.status(404).sendFile(path.join(root, '404.html')));

const PORT = process.env.PORT || 3000;
app.use((err, req, res, next) => res.status(err.status || 500).json({ ok: false }));

app.listen(PORT, () => {
  console.log(`Eifel Greens läuft auf Port ${PORT}`);
});

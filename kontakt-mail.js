// Kontaktformular → E-Mail. Zugangsdaten kommen nur aus Umgebungsvariablen, nie aus dem Code:
//   SMTP_PASS  (Pflicht)  Passwort des Postfachs
//   SMTP_USER  (Standard: hello@eifelgreens.be)
//   SMTP_HOST / SMTP_PORT (Standard: smtp.hostinger.com / 465)
//   MAIL_TO    (Standard: SMTP_USER)
const USER = process.env.SMTP_USER || 'hello@eifelgreens.be';
const HOST = process.env.SMTP_HOST || 'smtp.hostinger.com';
const PORT = Number(process.env.SMTP_PORT) || 465;

const FIELDS = [
  ['vorname', 'Vorname', 80], ['nachname', 'Nachname', 80], ['unternehmen', 'Unternehmen', 120],
  ['email', 'E-Mail', 150], ['telefon', 'Telefon', 40], ['interesse', 'Interesse', 60],
  ['lieferrhythmus', 'Lieferrhythmus', 60], ['nachricht', 'Nachricht', 5000],
];

let transport;
function getTransport() {
  const nodemailer = require('nodemailer'); // hier geladen, damit die Website auch ohne das Paket läuft
  if (!process.env.SMTP_PASS) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: HOST, port: PORT, secure: PORT === 465, requireTLS: PORT !== 465 && HOST !== '127.0.0.1',
      auth: { user: USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    });
  }
  return transport;
}

// Einfacher Spamschutz: höchstens 5 Anfragen pro Absender und 60 insgesamt pro Stunde
const HOUR = 60 * 60 * 1000;
let hits = [];
function tooMany(ip) {
  const now = Date.now();
  hits = hits.filter(h => now - h.t < HOUR);
  if (hits.length >= 60 || hits.filter(h => h.ip === ip).length >= 5) return true;
  hits.push({ t: now, ip });
  return false;
}

module.exports = async function kontakt(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (body.website) return res.json({ ok: true }); // verstecktes Feld, füllen nur Bots aus

  const d = {};
  for (const [key, , max] of FIELDS) {
    let v = typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '';
    if (key !== 'nachricht') v = v.replace(/[\r\n\t]+/g, ' ');
    d[key] = v;
  }
  if (!d.vorname || !d.nachname || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(d.email)) {
    return res.status(400).json({ ok: false, error: 'eingabe' });
  }

  try {
    const mailer = getTransport();
    if (!mailer) {
      console.error('Kontaktformular: SMTP_PASS ist nicht gesetzt.');
      return res.status(503).json({ ok: false, error: 'nicht-eingerichtet' });
    }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (tooMany(ip)) return res.status(429).json({ ok: false, error: 'zu-viele' });

    const who = d.unternehmen || `${d.vorname} ${d.nachname}`;
    await mailer.sendMail({
      from: { name: 'Eifel Greens Website', address: USER },
      to: process.env.MAIL_TO || USER,
      replyTo: { name: `${d.vorname} ${d.nachname}`, address: d.email },
      subject: `Anfrage über die Website: ${who}`,
      text: FIELDS.filter(([k]) => d[k]).map(([k, label]) => (k === 'nachricht' ? `\n${label}:\n${d[k]}` : `${label}: ${d[k]}`)).join('\n')
        + '\n\n--\nMit "Antworten" schreiben Sie direkt an den Kunden.',
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Kontaktformular: Versand fehlgeschlagen:', err.code || '', err.message);
    res.status(502).json({ ok: false, error: 'versand' });
  }
};

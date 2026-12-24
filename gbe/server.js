// GBÈ — serveur (MVP VBG).
// Modèle : signalement CONFIDENTIEL. Un signalement est reçu puis stocké en
// privé (data/reports.json). Il n'est JAMAIS rediffusé aux autres utilisateurs.
// Seul un agent habilité, muni de la clé (GBE_AGENT_KEY), peut le consulter via
// le tableau de bord. Anonymat par défaut : aucune identité collectée.
//
// Zéro dépendance : uniquement les modules natifs de Node.

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { extname, join, normalize, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC_DIR = join(__dirname, 'public');
// Dossier de données configurable : pointer GBE_DATA_DIR vers un disque
// persistant (ex. Render Disk) pour conserver signalements & vocaux entre déploiements.
const DATA_DIR = process.env.GBE_DATA_DIR || join(__dirname, 'data');
const AUDIO_DIR = join(DATA_DIR, 'audio');
const REPORTS_FILE = join(DATA_DIR, 'reports.json');
const PORT = process.env.PORT || 3100;
// Clé agent : À DÉFINIR en production (variable d'env). Valeur de dev par défaut.
const AGENT_KEY = process.env.GBE_AGENT_KEY || 'demo-inf';

const TYPES = new Set(['physique', 'sexuelle', 'psychologique', 'economique', 'mariage', 'mgf', 'autre']);
const TYPE_LABEL = {
  physique: 'Physique', sexuelle: 'Sexuelle', psychologique: 'Psychologique',
  economique: 'Économique', mariage: 'Mariage forcé/précoce', mgf: 'Mutilation (MGF)', autre: 'Autre'
};
const ZONES = ['Alibori','Atacora','Atlantique','Borgou','Collines','Couffo','Donga','Littoral','Mono','Ouémé','Plateau','Zou'];
const MAX_TEXT = 800;
const MAX_REPORTS = 20000;
const MAX_AUDIO = 8 * 1024 * 1024; // 8 Mo
const AUDIO_EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a' };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
  '.webm': 'audio/webm', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

async function ensureData() {
  if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
  if (!existsSync(AUDIO_DIR)) await mkdir(AUDIO_DIR, { recursive: true });
  if (!existsSync(REPORTS_FILE)) await writeFile(REPORTS_FILE, '[]', 'utf-8');
}
async function loadReports() { try { return JSON.parse(await readFile(REPORTS_FILE, 'utf-8')); } catch { return []; } }
async function saveReports(list) { await writeFile(REPORTS_FILE, JSON.stringify(list.slice(-MAX_REPORTS)), 'utf-8'); }

// On ne garde QUE le strict nécessaire. Aucune identité, aucun GPS.
function sanitize(item) {
  if (!item || typeof item !== 'object') return null;
  const type = TYPES.has(item.type) ? item.type : 'autre';
  const text = String(item.text ?? '').slice(0, MAX_TEXT).trim();
  const zone = ZONES.includes(item.zone) ? item.zone : '';
  let audioUrl = '';
  if (typeof item.audioUrl === 'string' && /^\/audio\/[A-Za-z0-9._-]+$/.test(item.audioUrl)) audioUrl = item.audioUrl;
  const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : Date.now();
  const id = randomUUID(); // on régénère l'id côté serveur
  const out = { id, type, text, zone, createdAt };
  if (audioUrl) out.audioUrl = audioUrl;
  return out;
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function sendJson(res, code, obj) { cors(res); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('trop gros')); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts)));
    req.on('error', reject);
  });
}

// Limite d'abus simple (en mémoire) : N requêtes / fenêtre par IP.
const RL_WINDOW = 60 * 1000;
const hits = new Map(); // ip -> [timestamps]
function clientIp(req) {
  const xf = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xf || req.socket.remoteAddress || 'ip';
}
function rateLimited(req, max) {
  const ip = clientIp(req), now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < RL_WINDOW);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) { for (const [k, v] of hits) if (!v.some((t) => now - t < RL_WINDOW)) hits.delete(k); }
  return arr.length > max;
}

function aggregate(list) {
  const byType = {}, byZone = {};
  for (const r of list) {
    byType[r.type] = (byType[r.type] || 0) + 1;
    const z = r.zone || '—'; byZone[z] = (byZone[z] || 0) + 1;
  }
  return { total: list.length, byType, byZone };
}

async function handleApi(req, res, url) {
  // Réception d'un signalement (public → privé). Pas de rediffusion.
  if (req.method === 'POST' && url.pathname === '/api/report') {
    if (rateLimited(req, 20)) return sendJson(res, 429, { ok: false, error: 'trop de requêtes' });
    let payload;
    try { payload = JSON.parse((await readBody(req, 1_000_000)).toString('utf-8')); } catch { return sendJson(res, 400, { ok: false }); }
    const clean = sanitize(payload);
    if (!clean) return sendJson(res, 422, { ok: false });
    const list = await loadReports();
    list.push(clean);
    await saveReports(list);
    return sendJson(res, 200, { ok: true }); // on ne renvoie aucune donnée
  }

  // Dépôt d'un fichier audio (témoignage). URL non devinable (UUID).
  if (req.method === 'POST' && url.pathname === '/api/audio') {
    if (rateLimited(req, 10)) return sendJson(res, 429, { ok: false, error: 'trop de requêtes' });
    const ct = (req.headers['content-type'] || '').split(';')[0].trim();
    const ext = AUDIO_EXT[ct];
    if (!ext) return sendJson(res, 415, { ok: false, error: 'format audio non accepté' });
    let buf;
    try { buf = await readBody(req, MAX_AUDIO); } catch { return sendJson(res, 413, { ok: false, error: 'audio trop long' }); }
    if (!buf.length) return sendJson(res, 422, { ok: false, error: 'audio vide' });
    const id = randomUUID();
    const name = id + '.' + ext;
    await writeFile(join(AUDIO_DIR, name), buf);
    return sendJson(res, 200, { ok: true, url: '/audio/' + name });
  }

  // Lecture réservée AGENT (clé requise). Liste + statistiques agrégées.
  if (req.method === 'GET' && url.pathname === '/api/reports') {
    const key = url.searchParams.get('key') || '';
    if (key !== AGENT_KEY) return sendJson(res, 401, { ok: false, error: 'clé invalide' });
    const list = (await loadReports()).slice().sort((a, b) => b.createdAt - a.createdAt);
    return sendJson(res, 200, { ok: true, now: Date.now(), labels: TYPE_LABEL, stats: aggregate(list), items: list.slice(0, 1000) });
  }

  return sendJson(res, 404, { ok: false, error: 'route inconnue' });
}

async function serveAudio(req, res, url) {
  // Témoignage sensible : lecture réservée à l'agent (clé requise).
  if ((url.searchParams.get('key') || '') !== AGENT_KEY) { res.writeHead(401); return res.end('clé requise'); }
  const name = basename(decodeURIComponent(url.pathname));
  if (!/^[A-Za-z0-9._-]+$/.test(name)) { res.writeHead(400); return res.end('mauvais nom'); }
  try {
    const content = await readFile(join(AUDIO_DIR, name));
    res.writeHead(200, { 'Content-Type': MIME[extname(name)] || 'application/octet-stream', 'Cache-Control': 'private, max-age=31536000' });
    res.end(content);
  } catch { res.writeHead(404); res.end('introuvable'); }
}

async function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/agent') rel = '/agent.html';
  const safe = normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
  const filePath = join(PUBLIC_DIR, safe);
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('interdit'); }
  try {
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    try { const html = await readFile(join(PUBLIC_DIR, 'index.html')); res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(html); }
    catch { res.writeHead(404); res.end('introuvable'); }
  }
}

await ensureData();
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (url.pathname.startsWith('/audio/')) return await serveAudio(req, res, url);
    return await serveStatic(req, res, url);
  } catch { sendJson(res, 500, { ok: false, error: 'erreur serveur' }); }
});
server.listen(PORT, () => { console.log(`\n🟢 GBÈ prêt → http://localhost:${PORT}  (agent : /agent)\n`); });

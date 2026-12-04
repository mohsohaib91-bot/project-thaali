// Thaali AI server: receives a meal photo and/or description, asks Claude to estimate calories.
// Run: ANTHROPIC_API_KEY=sk-ant-... APP_TOKEN=pick-a-secret node server.js   (Node 18+, no dependencies)
const http = require('http');

const PORT = process.env.PORT || 8787;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const APP_TOKEN = process.env.APP_TOKEN || '';
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const LIMIT_PER_HOUR = +process.env.LIMIT_PER_HOUR || 30;
const MAX_BODY = 6 * 1024 * 1024;

if (!API_KEY) { console.error('Set ANTHROPIC_API_KEY first.'); process.exit(1); }

const SYSTEM = `You estimate calories and macros for meals logged in a food-tracking app used mostly by people in India and Pakistan.
You may get a photo, a text description, or both. Identify each distinct food or drink and estimate a realistic portion.
- Use typical home-style and restaurant portions for South Asian food (a roti is about 40 g, a katori/bowl of curry about 150-200 g, a plate of biryani about 350 g, a cup of chai about 150 ml with milk and sugar).
- Account for visible oil, ghee, cream, fried items and sugary drinks. If the description gives quantities, trust it over the photo.
- Cover modern cuisines too (burgers, pizza, pasta, coffee, desserts).
- If the image has no food and there is no description, return an empty items array.
Reply with ONLY a JSON object, no markdown, in this shape:
{"items":[{"name":"Chicken karahi","portion":"1 bowl (about 200 g)","kcal":380,"protein":30,"carbs":7,"fat":26,"confidence":"medium"}],"note":"one short sentence about the main uncertainty"}
confidence is "high", "medium" or "low". Numbers are totals for the portion, not per 100 g.`;

const hits = new Map();
function limited(ip) {
  const now = Date.now(); const list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= LIMIT_PER_HOUR) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list); return false;
}

function send(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-App-Token',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(new Error('Photo is too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('No JSON in model reply');
  return JSON.parse(text.slice(a, b + 1));
}

async function estimate({ image, mime, description }) {
  const content = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: mime || 'image/jpeg', data: image } });
  content.push({ type: 'text', text: description ? `The person says this is: ${String(description).slice(0, 500)}` : 'Estimate the calories in this photo.' });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1000, system: SYSTEM, messages: [{ role: 'user', content }] }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || 'Claude API error');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  const out = parseJson(text);
  const items = (Array.isArray(out.items) ? out.items : []).slice(0, 12).map(i => ({
    name: String(i.name || 'Food').slice(0, 80), portion: String(i.portion || '1 serving').slice(0, 80),
    kcal: Math.max(0, Math.round(+i.kcal || 0)), protein: Math.max(0, +i.protein || 0), carbs: Math.max(0, +i.carbs || 0), fat: Math.max(0, +i.fat || 0),
    confidence: ['high', 'medium', 'low'].includes(i.confidence) ? i.confidence : 'medium',
  }));
  return { items, note: String(out.note || '').slice(0, 200) };
}

http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true });
  if (req.method !== 'POST' || req.url !== '/estimate') return send(res, 404, { error: 'Not found' });
  if (APP_TOKEN && req.headers['x-app-token'] !== APP_TOKEN) return send(res, 401, { error: 'Wrong app token. Check it in You → AI photo estimate.' });
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
  if (limited(ip)) return send(res, 429, { error: 'Too many photos this hour. Try again later.' });
  try {
    const body = JSON.parse(await readBody(req) || '{}');
    if (!body.image && !body.description) return send(res, 400, { error: 'Send a photo or a description.' });
    send(res, 200, await estimate(body));
  } catch (e) {
    console.error(e.message);
    send(res, 500, { error: 'Could not estimate this meal. Try again.' });
  }
}).listen(PORT, () => console.log(`Thaali AI server on :${PORT}`));

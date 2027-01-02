/* Φέρνει μία 3D κίνηση από το CrossFitOS. Το κλειδί μένει εδώ, στον server (CROSSFITOS_KEY στο Vercel). */
const IDS = ['snatch', 'clean', 'clean-and-jerk', 'hang-clean', 'kettlebell-snatch'];
const ok = u => typeof u === 'string' && u.startsWith('https://crossfitos.com/');
module.exports = async (req, res) => {
  const fail = (s, e) => { res.setHeader('Cache-Control', 'no-store'); res.status(s).json({ error: e }); };
  const id = String((req.query && req.query.id) || '');
  if (req.method !== 'GET') return fail(405, 'method');
  if (!IDS.includes(id)) return fail(404, 'unknown');
  const key = process.env.CROSSFITOS_KEY;
  if (!key) return fail(503, 'no_key');
  try {
    const r = await fetch('https://crossfitos.com/api/v1/exercises/' + id, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.log('crossfitos', r.status); return fail(502, 'upstream'); }
    const d = (await r.json()).data || {}, clip = d.clip && d.clip.url;
    const left = Math.floor((Date.parse(d.media_expires_at) - Date.now()) / 1000);
    if (!ok(clip) || !(left > 60)) return fail(502, 'bad_data');
    const poster = d.frames && d.frames[0] && d.frames[0].url;
    /* μία κλήση την ώρα για όλους μαζί, και ποτέ link που έληξε */
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + Math.min(3600, left - 30));
    res.status(200).json({ clip, poster: ok(poster) ? poster : '', page: ok(d.page_url) ? d.page_url : 'https://crossfitos.com/exercises/' + id });
  } catch (e) { console.log('crossfitos', e && e.name); fail(502, 'upstream'); }
};

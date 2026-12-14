// Slides for each scene, 1920x1080, light theme. Copied from the skill's templates/ folder.
// Each scene has build stages: an element with data-s="n" shows once stage >= n.
// `triggers` lists, for stages 1, 2, ..., the narration word that reveals that stage (matched in order, by word start).
// Replace the example scenes below with this video's scenes. Keep ids in step with narration.json.

const CSS = `
:root{--bg:#F7F8FB;--ink:#0F172A;--muted:#475569;--line:#D9DEE7;--card:#FFFFFF;
--blue:#2563EB;--blue-soft:#E8EFFE;--green:#15803D;--green-soft:#E3F5E9;--red:#C2410C;--red-soft:#FDEBE3;
--amber:#B45309;--amber-soft:#FEF3C7;--violet:#6D28D9;--violet-soft:#EFE9FD}
*{box-sizing:border-box}
body{margin:0;width:1920px;height:1080px;background:var(--bg);color:var(--ink);
font-family:-apple-system,'SF Pro Display','Helvetica Neue',Arial,sans-serif;overflow:hidden;position:relative}
.top{position:absolute;left:120px;right:120px;top:70px;display:flex;align-items:baseline;gap:28px}
.kicker{font-size:26px;letter-spacing:3px;text-transform:uppercase;color:var(--blue);font-weight:700}
h1{margin:0;font-size:64px;font-weight:750;letter-spacing:-1px}
.stage{position:absolute;left:120px;right:120px;top:200px;bottom:190px}
.card{background:var(--card);border:2px solid var(--line);border-radius:22px;padding:30px 34px}
.muted{color:var(--muted)}
.tag{display:inline-block;font-size:24px;font-weight:700;padding:6px 16px;border-radius:999px}
.t-green{background:var(--green-soft);color:var(--green)}
.t-red{background:var(--red-soft);color:var(--red)}
.t-amber{background:var(--amber-soft);color:var(--amber)}
.t-blue{background:var(--blue-soft);color:var(--blue)}
.t-violet{background:var(--violet-soft);color:var(--violet)}
.en{font-size:34px;font-weight:600}
.es{font-size:34px;font-style:italic}
.lbl{font-size:22px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.hide{opacity:0}
.arrow{font-size:40px;color:var(--muted);text-align:center}
.foot{position:absolute;left:120px;right:120px;bottom:40px;font-size:22px;color:#94A3B8}
`;

const page = (body, stage, { kicker, title } = {}) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
${title ? `<div class="top"><div class="kicker">${kicker}</div><h1>${title}</h1></div>` : ''}
${body}
<script>document.querySelectorAll('[data-s]').forEach(e=>{if(+e.dataset.s>${stage})e.classList.add('hide')});</script>
</body></html>`;

const pill = (txt, cls) => `<span class="tag ${cls}">${txt}</span>`;

// Small SVG icons.
const icon = {
	db: (c = '#2563EB', s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>`,
	ai: (c = '#6D28D9', s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/><path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9z"/></svg>`,
	server: (c = '#0F172A', s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><circle cx="7" cy="6.5" r="1" fill="${c}"/><circle cx="7" cy="17.5" r="1" fill="${c}"/></svg>`,
	person: (c = '#15803D', s = 56) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`,
	clock: (c = '#B45309', s = 56) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
	check: (c = '#15803D', s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.6"><path d="M4 12.5l5 5L20 6.5"/></svg>`,
	cross: (c = '#C2410C', s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.6"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
};

// Numbered step box for flows.
const step = (n, title, sub = '', color = 'var(--ink)') => `<div class="card" style="padding:20px 24px;min-width:280px">
  <div class="lbl" style="color:var(--blue)">Step ${n}</div>
  <div style="font-size:32px;font-weight:700;color:${color}">${title}</div>
  ${sub ? `<div class="muted" style="font-size:24px;margin-top:6px">${sub}</div>` : ''}</div>`;

// Layout tips learned the hard way:
// - Fill the frame: if a slide looks empty, wrap the stage content in <div style="zoom:1.2"> (1.1 to 1.3).
// - Keep text at least 24px; titles 64px; captions sit in the bottom 190px, so keep content above it.
// - No people's names, customer data or secrets on screen. Use placeholders like cam@example.com.

const scenes = {
	// Title card: reveals the three parts as they are spoken.
	s01: {
		triggers: ['problem,', 'how', 'next.'],
		html: (st) => page(`
<div style="position:absolute;left:160px;top:250px">
  <div style="display:flex;gap:18px;align-items:center">${pill('Product', 't-blue')} ${pill('TICKET-123', 't-violet')}</div>
  <div style="font-size:120px;font-weight:800;letter-spacing:-3px;margin-top:34px;line-height:1.02">Video<br>Title Here</div>
  <div style="font-size:42px;color:var(--muted);margin-top:30px">One-line promise of the video.</div>
  <div style="display:flex;gap:22px;margin-top:64px;font-size:34px;font-weight:600">
    <div data-s="1" class="card" style="padding:18px 30px">1 · The problem</div>
    <div data-s="2" class="card" style="padding:18px 30px">2 · How it works</div>
    <div data-s="3" class="card" style="padding:18px 30px">3 · What comes next</div>
  </div>
</div>`, st),
	},

	// Three cards, one per term, revealed as each term is spoken.
	s02: {
		triggers: ['cache', 'embedding'],
		html: (st) => page(`
<div class="stage"><div style="zoom:1.12;display:flex;gap:36px;align-items:stretch">
  <div class="card" style="flex:1">
    <div style="display:flex;align-items:center;gap:16px">${icon.server()}<div style="font-size:44px;font-weight:750">Service</div></div>
    <div style="font-size:30px;margin-top:16px;line-height:1.35">What it is, in one plain sentence.</div>
  </div>
  <div data-s="1" class="card" style="flex:1">
    <div style="display:flex;align-items:center;gap:16px">${icon.db()}<div style="font-size:44px;font-weight:750">Cache</div></div>
    <div style="font-size:30px;margin-top:16px;line-height:1.35">A store of answers we already have, so we don’t ask again.</div>
  </div>
  <div data-s="2" class="card" style="flex:1">
    <div style="display:flex;align-items:center;gap:16px">${icon.ai()}<div style="font-size:44px;font-weight:750">Embedding</div></div>
    <div style="font-size:30px;margin-top:16px;line-height:1.35">A list of numbers that captures what a sentence means.</div>
  </div>
</div></div>`, st, { kicker: 'Key terms', title: 'Three words' }),
	},

	// A flow of steps that builds left to right.
	s03: {
		triggers: ['checks', 'returns'],
		html: (st) => page(`
<div class="stage"><div style="zoom:1.15;display:flex;align-items:center;gap:24px;margin-top:60px">
  ${step(1, 'Request comes in', 'one line of text')}
  <div class="arrow">→</div>
  <div data-s="1">${step(2, 'Check the cache', 'exact match first')}</div>
  <div data-s="1" class="arrow">→</div>
  <div data-s="2">${step(3, 'Return the answer', 'already approved', 'var(--green)')}</div>
</div></div>`, st, { kicker: 'How it works', title: 'The flow' }),
	},

	// Closing card.
	s04: {
		triggers: [],
		html: (st) => page(`
<div style="position:absolute;left:0;right:0;top:330px;text-align:center">
  <div style="font-size:96px;font-weight:800;letter-spacing:-2px">The one thing to remember.</div>
  <div style="font-size:96px;font-weight:800;letter-spacing:-2px;color:var(--blue)">Said in five words.</div>
  <div style="margin-top:50px;font-size:32px" class="muted">Where to read more</div>
</div>`, st),
	},
};

module.exports = { scenes };

// Builds an explainer video from a project folder: slide stages + voice clips + burned-in captions, plus an .srt.
// Run from the project folder (or pass it as the first argument):
//   VOICE=kokoro node ~/.claude/skills/make-video/scripts/build.cjs [projectDir]
//   STILLS=1 node ~/.claude/skills/make-video/scripts/build.cjs [projectDir]   (slide PNGs only, for a visual check)
// The project folder holds narration.json, slides.cjs, video.json and audio-<VOICE>/<id>.wav + durations.json.
// Homebrew ffmpeg here has no drawtext, so captions and slides are PNGs rendered with Playwright and laid on with overlay.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(process.argv[2] || process.cwd());
const FFMPEG = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
const VOICE = process.env.VOICE || 'kokoro';

function loadPlaywright() {
	// Look in the skill folder first (npm install puts playwright there), then the project folder.
	const tries = [process.env.PLAYWRIGHT_MODULE, 'playwright', '@playwright/test'].filter(Boolean);
	for (const t of tries) {
		try { return require(require.resolve(t, { paths: [path.join(__dirname, '..'), ROOT, __dirname] })); } catch (e) { /* try next */ }
	}
	throw new Error('Playwright not found. Run "npm install" in the skill folder, or set PLAYWRIGHT_MODULE to a folder with playwright or @playwright/test.');
}
const { chromium } = loadPlaywright();

const config = fs.existsSync(path.join(ROOT, 'video.json')) ? require(path.join(ROOT, 'video.json')) : {};
const NAME = config.name || path.basename(ROOT).replace(/-video$/, '');
const { scenes } = require(path.join(ROOT, 'slides.cjs'));
const narration = require(path.join(ROOT, 'narration.json'));
const BUILD = path.join(ROOT, 'build', VOICE);
const SLIDES = path.join(ROOT, 'build', 'slides');
const CAPS = path.join(BUILD, 'captions');
const SEGS = path.join(BUILD, 'segments');
for (const d of [BUILD, SLIDES, CAPS, SEGS]) fs.mkdirSync(d, { recursive: true });

const AUDIO_LEAD = config.audioLead ?? 0.5; // silence before the voice starts in each scene
const TAIL = config.tail ?? 0.9; // hold after the voice ends
const FADE = 0.35; // reveal fade for build stages

const norm = (w) => w.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9'-]/g, '');

// Time (s, from scene start) when each stage appears, by word position in the narration.
function stageTimes(item, audioLen) {
	const words = item.text.split(/\s+/);
	let from = 0;
	return (scenes[item.id].triggers || []).map((t) => {
		const want = norm(t);
		const idx = words.findIndex((w, i) => i >= from && norm(w).startsWith(want));
		if (idx < 0) throw new Error(`Trigger "${t}" not found in ${item.id} (after word ${from})`);
		from = idx + 1;
		return AUDIO_LEAD + (idx / words.length) * audioLen - 0.15;
	});
}

// Splits narration into short caption lines, timed by word count across the audio.
function captionChunks(text, audioLen) {
	const sentences = text.split(/(?<=[.?!])\s+/);
	const pieces = [];
	for (const s of sentences) {
		const words = s.split(/\s+/);
		if (words.length > 14) {
			const parts = s.split(/(?<=[,:;])\s+/);
			let cur = '';
			for (const p of parts) {
				if (cur && (cur + ' ' + p).split(/\s+/).length > 13) {
					pieces.push(cur);
					cur = p;
				} else cur = cur ? `${cur} ${p}` : p;
			}
			if (cur) pieces.push(cur);
		} else pieces.push(s);
	}
	const merged = [];
	for (const p of pieces) {
		const last = merged[merged.length - 1];
		if (last && (last.split(/\s+/).length < 5 || p.split(/\s+/).length < 4) &&
			(last + ' ' + p).split(/\s+/).length <= 14) merged[merged.length - 1] = `${last} ${p}`;
		else merged.push(p);
	}
	const total = merged.reduce((n, p) => n + p.split(/\s+/).length, 0);
	let t = AUDIO_LEAD;
	return merged.map((p) => {
		const len = (p.split(/\s+/).length / total) * audioLen;
		const chunk = { text: p, start: t, end: t + len };
		t += len;
		return chunk;
	});
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const captionHtml = (text) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:1920px;height:1080px;background:transparent;font-family:-apple-system,'Helvetica Neue',Arial,sans-serif">
<div style="position:absolute;left:0;right:0;bottom:44px;display:flex;justify-content:center">
<div style="max-width:1600px;padding:14px 30px;border-radius:14px;background:rgba(15,23,42,0.86);color:#fff;font-size:40px;line-height:1.3;font-weight:500;text-align:center">${esc(text)}</div></div></body></html>`;

const run = (args) => execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });

(async () => {
	for (const item of narration) if (!scenes[item.id]) throw new Error(`slides.cjs has no scene "${item.id}"`);
	const browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

	// Slides: one PNG per build stage.
	const stagePngs = {};
	for (const item of narration) {
		const sc = scenes[item.id];
		stagePngs[item.id] = [];
		for (let st = 0; st <= (sc.triggers || []).length; st++) {
			const png = path.join(SLIDES, `${item.id}-${st}.png`);
			await page.setContent(sc.html(st));
			await page.evaluate(() => document.fonts.ready);
			await page.screenshot({ path: png });
			stagePngs[item.id].push(png);
		}
	}
	if (process.env.STILLS) {
		await browser.close();
		console.log('Stills in', SLIDES);
		return;
	}

	const audioDir = path.join(ROOT, `audio-${VOICE}`);
	const durations = require(path.join(audioDir, 'durations.json'));
	const plan = [];
	for (const item of narration) {
		if (!durations[item.id]) throw new Error(`No audio duration for ${item.id} in ${audioDir}`);
		const chunks = captionChunks(item.caption || item.text, durations[item.id]);
		for (const [i, c] of chunks.entries()) {
			c.png = path.join(CAPS, `${item.id}-${i}.png`);
			await page.setContent(captionHtml(c.text));
			await page.screenshot({ path: c.png, omitBackground: true });
		}
		const len = AUDIO_LEAD + durations[item.id] + TAIL;
		plan.push({ id: item.id, len, chunks, stages: stageTimes(item, durations[item.id]) });
	}
	await browser.close();

	const encode = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
		'-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2'];

	const outputs = [];
	plan.forEach((p, si) => {
		const L = p.len.toFixed(3);
		const pngs = stagePngs[p.id];
		const inputs = [];
		for (const png of pngs) inputs.push('-loop', '1', '-t', L, '-i', png);
		const audioIdx = pngs.length;
		inputs.push('-i', path.join(audioDir, `${p.id}.wav`));
		const capBase = audioIdx + 1;
		for (const c of p.chunks) inputs.push('-loop', '1', '-t', L, '-i', c.png);

		let f = `[0:v]fps=30,format=yuv420p[b0]`;
		let cur = 'b0';
		p.stages.forEach((t, i) => {
			const st = Math.max(0.05, t);
			f += `;[${i + 1}:v]fps=30,format=rgba,fade=in:st=${st.toFixed(2)}:d=${FADE}:alpha=1[s${i + 1}]`;
			f += `;[${cur}][s${i + 1}]overlay=shortest=1[b${i + 1}]`;
			cur = `b${i + 1}`;
		});
		p.chunks.forEach((c, i) => {
			f += `;[${cur}][${capBase + i}:v]overlay=enable='between(t,${c.start.toFixed(2)},${c.end.toFixed(2)})'[c${i}]`;
			cur = `c${i}`;
		});
		const first = si === 0;
		const last = si === plan.length - 1;
		const fades = [first ? 'fade=in:st=0:d=0.6' : 'fade=in:st=0:d=0.25',
			last ? `fade=out:st=${(p.len - 1).toFixed(2)}:d=1` : `fade=out:st=${(p.len - 0.25).toFixed(2)}:d=0.25`];
		f += `;[${cur}]${fades.join(',')}[v]`;
		f += `;[${audioIdx}:a]aresample=48000,adelay=${AUDIO_LEAD * 1000}:all=1,apad,atrim=0:${L}[a]`;
		const out = path.join(SEGS, `${String(si + 1).padStart(2, '0')}-${p.id}.mp4`);
		run([...inputs, '-filter_complex', f, '-map', '[v]', '-map', '[a]', '-t', L, ...encode, out]);
		outputs.push(out);
		console.log('scene', p.id, L, 's');
	});

	const list = path.join(BUILD, 'concat.txt');
	fs.writeFileSync(list, outputs.map((o) => `file '${o}'`).join('\n'));
	const base = `${NAME}-${VOICE}`;
	const final = path.join(ROOT, `${base}.mp4`);
	run(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', final]);

	let t = 0;
	let n = 1;
	const fmt = (x) => new Date(x * 1000).toISOString().slice(11, 23).replace('.', ',');
	const srt = [];
	const timeline = [];
	for (const p of plan) {
		for (const c of p.chunks) srt.push(`${n++}\n${fmt(t + c.start)} --> ${fmt(t + c.end)}\n${c.text}\n`);
		timeline.push({ id: p.id, start: +t.toFixed(2), len: +p.len.toFixed(2), stages: p.stages.map((s) => +(t + s).toFixed(2)) });
		t += p.len;
	}
	fs.writeFileSync(path.join(ROOT, `${base}.srt`), srt.join('\n'));
	fs.writeFileSync(path.join(BUILD, 'timeline.json'), JSON.stringify(timeline, null, 1));
	console.log('FINAL', final, 'length', t.toFixed(1));
})().catch((e) => {
	console.error(e.message || e);
	process.exit(1);
});

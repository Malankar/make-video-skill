// Makes one voice clip per scene with the Kokoro-82M model (free, runs on this Mac), loudness-matched,
// into <project>/audio-kokoro/. Runs offline: run setup-kokoro.sh once first.
// Run from the project folder: node ~/.claude/skills/make-video/scripts/make-audio-kokoro.cjs [voice] [speed]
// Default voice af_heart at speed 0.85 (a medium pace, about 160 words per minute; 1.0 is about 175). Other voices: af_bella, am_adam, bf_emma, ... (see the model card).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = process.cwd();
const FF = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';
const FP = fs.existsSync('/opt/homebrew/bin/ffprobe') ? '/opt/homebrew/bin/ffprobe' : 'ffprobe';
const VENV = process.env.KOKORO_VENV || path.join(os.homedir(), '.cache', 'make-video', 'kokoro-venv');
const GEN = path.join(VENV, 'bin', 'mlx_audio.tts.generate');
const MODEL = 'mlx-community/Kokoro-82M-bf16';
const voice = process.argv[2] || 'af_heart';
const speed = process.argv[3] || '0.85';
if (!fs.existsSync(GEN)) {
	console.error(`Kokoro is not set up. Run: bash ${path.join(__dirname, 'setup-kokoro.sh')}`);
	process.exit(2);
}
const out = path.join(ROOT, 'audio-kokoro');
fs.mkdirSync(out, { recursive: true });
const narration = require(path.join(ROOT, 'narration.json'));
// The first letter of a Kokoro voice name is its language: a = American English, b = British English.
const lang = voice[0];
const env = { ...process.env, HF_HUB_OFFLINE: '1' };
const durations = {};
for (const s of narration) {
	const raw = path.join(out, `${s.id}-raw.wav`);
	const wav = path.join(out, `${s.id}.wav`);
	fs.rmSync(raw, { force: true });
	execFileSync(GEN, ['--model', MODEL, '--voice', voice, '--lang_code', lang, '--speed', speed,
		'--text', s.text, '--output_path', out, '--file_prefix', `${s.id}-raw`, '--audio_format', 'wav',
		'--join_audio'], { env, stdio: ['ignore', 'ignore', 'pipe'] });
	if (!fs.existsSync(raw)) throw new Error(`Kokoro wrote no clip for scene ${s.id}`);
	// Kokoro leaves about 0.3 s of silence before and 0.45 s after each clip. Trim both ends to 0.05 s so the
	// gap between scenes stays under 2 s once build.cjs adds its own lead and tail.
	const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05';
	execFileSync(FF, ['-v', 'error', '-y', '-i', raw, '-af',
		`${trim},areverse,${trim},areverse,aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11`,
		'-ar', '48000', '-ac', '1', wav]);
	fs.unlinkSync(raw);
	durations[s.id] = +execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration',
		'-of', 'csv=p=0', wav]).toString().trim();
}
fs.writeFileSync(path.join(out, 'durations.json'), JSON.stringify(durations, null, 1));
const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(durations, 'total', total.toFixed(1), 's');

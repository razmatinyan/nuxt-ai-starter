// Renders ai/demo/social-preview.png (1280×640), the image GitHub shows when the repo link is shared.
// Upload it in the repo's Settings → General → Social preview. Run: node ai/demo/social-preview.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { brandIcons } from '../setup/brand-icons.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const html = join(here, 'social-preview.html')
const png = join(here, 'social-preview.png')

const tile = (key, color) => {
	const icon = brandIcons[key]
	return `<div class="tile"><svg viewBox="0 0 24 24" fill="${color ?? icon.hex}"><path d="${icon.path}"/></svg></div>`
}

writeFileSync(html, `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap" rel="stylesheet">
<style>
	* { box-sizing: border-box; margin: 0 }
	html, body { width: 1280px; height: 640px; background: #0b0b0d; color: #f4f4f5; font-family: Inter, sans-serif }
	body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 36px; text-align: center }
	.brand { display: flex; align-items: center; gap: 16px; font-size: 30px; font-weight: 500; color: #d4d4d8 }
	.brand svg { width: 44px; height: 44px }
	h1 { font-size: 64px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.08; max-width: 1000px }
	h1 span { color: #00dc82 }
	.tiles { display: flex; gap: 16px }
	.tile { width: 76px; height: 76px; border-radius: 18px; background: #18181b; border: 1px solid #27272a; display: grid; place-items: center }
	.tile svg { width: 38px; height: 38px }
	.command { background: #fff; color: #0b0b0d; border-radius: 999px; padding: 16px 32px; font-size: 26px; font-weight: 500 }
</style></head>
<body>
	<div class="brand"><svg viewBox="0 0 24 24" fill="${brandIcons.nuxt.hex}"><path d="${brandIcons.nuxt.path}"/></svg>Nuxt AI starter</div>
	<h1>Every AI agent writes <span>the same Nuxt code</span> as you do</h1>
	<div class="tiles">${tile('claude')}${tile('codex', '#f4f4f5')}${tile('cursor', '#f4f4f5')}${tile('copilot', '#f4f4f5')}</div>
	<div class="command">npm create nuxt-ai-starter@latest</div>
</body></html>
`)

const browsers = [
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
]
const browser = browsers.find(existsSync)
if (!browser) {
	throw new Error('No Chrome or Edge found. Open social-preview.html and take a 1280×640 screenshot instead.')
}
execFileSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--virtual-time-budget=5000', '--window-size=1280,640', `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore' })
rmSync(html)
console.log(`Wrote ${png}`)

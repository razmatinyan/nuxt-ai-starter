// Runs the setup wizard before the first `dev` when the project was created without it
// (create nuxt, giget, "Use this template"). The wizard rewrites the dev script, so this only runs once.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { stdin, stdout } from 'node:process'

const config = existsSync('ai.config.json') ? JSON.parse(readFileSync('ai.config.json', 'utf8')) : null
if (config?.setupDone) {
	process.exit(0)
}

if (!stdin.isTTY) {
	stdout.write('Setup has not run yet. Run it with: node ai/setup/index.mjs\n')
	process.exit(0)
}

stdout.write('\nFirst run: starting the setup wizard. You can re-run it any time with node ai/setup/index.mjs\n')
const wizard = spawnSync(process.execPath, ['ai/setup/index.mjs'], { stdio: 'inherit' })
process.exit(wizard.status ?? 1)

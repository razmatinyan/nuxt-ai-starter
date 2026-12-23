// Installs the pre-commit hook (simple-git-hooks → lint-staged → eslint --fix).
// Skips quietly outside a git checkout (Docker builds, CI, tarballs).
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const root = process.cwd()
if (process.env.SKIP_INSTALL_SIMPLE_GIT_HOOKS || !existsSync(resolve(root, '.git'))) {
	process.exit(0)
}

try {
	const require = createRequire(resolve(root, 'package.json'))
	const pkg = require.resolve('simple-git-hooks/package.json')
	const cli = resolve(pkg, '..', 'cli.js')
	spawnSync(process.execPath, [cli], { cwd: root, stdio: 'inherit' })
}
catch {
	// simple-git-hooks not installed yet (first `install` before setup): nothing to do.
}

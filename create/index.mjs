#!/usr/bin/env node
// Creates a project from the Nuxt AI starter: downloads the template to a temporary folder,
// runs its setup wizard against the new project folder, then deletes the temporary copy.
// The project only gets the files it needs; the wizard itself never ends up in it.
//
//   npm create nuxt-ai-starter@latest my-app
//   pnpm create nuxt-ai-starter my-app
//   npx create-nuxt-ai-starter@latest --config    (in a project: change the AI agent rules)
//   npx create-nuxt-ai-starter@latest --update    (in a project: add modules or features)
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline/promises'
import { parseArgs, styleText } from 'node:util'
import { downloadTemplate } from 'giget'

const DEFAULT_TEMPLATE = 'gh:razmatinyan/nuxt-ai-starter'

const { values: args, positionals } = parseArgs({
	allowPositionals: true,
	allowNegative: true,
	options: {
		template: { type: 'string', short: 't', default: DEFAULT_TEMPLATE },
		config: { type: 'boolean', default: false },
		update: { type: 'boolean', default: false },
		force: { type: 'boolean', short: 'f', default: false },
		git: { type: 'boolean', default: true },
		help: { type: 'boolean', short: 'h', default: false },
		// Passed through to the setup wizard.
		preset: { type: 'string' },
		pm: { type: 'string' },
		editors: { type: 'string' },
		yes: { type: 'boolean', short: 'y' },
		install: { type: 'boolean' },
	},
})

const say = text => stdout.write(`${text}\n`)
const ok = text => say(`${styleText('green', '✓')} ${text}`)

if (args.help) {
	say(`Usage:
  npm create nuxt-ai-starter@latest [folder] -- [options]     new project
  npx create-nuxt-ai-starter@latest --config                  change the AI agent rules of this project
  npx create-nuxt-ai-starter@latest --update                  add modules or features to this project

Options:
  --template, -t <source>  giget source or local folder (default: ${DEFAULT_TEMPLATE}; add #branch for a branch)
  --force, -f              use a folder that isn't empty
  --no-git                 don't run git init

Setup wizard options:
  --preset <name>          minimal | saas | content | custom
  --pm <name>              pnpm | npm
  --editors <list>         vscode,zed,jetbrains (default: detected)
  --yes, -y                accept defaults without asking
  --no-install             write files only`)
	process.exit(0)
}

async function main() {
	const existing = args.config || args.update
	const folder = existing ? '.' : positionals[0] ?? await askFolder()
	const target = resolve(folder)

	if (existing && !existsSync(join(target, 'ai.config.json'))) {
		throw new Error('No ai.config.json here. Run this from a project created with create-nuxt-ai-starter.')
	}
	if (!existing && existsSync(target) && readdirSync(target).length > 0 && !args.force) {
		throw new Error(`${folder} is not empty. Pick another folder or pass --force.`)
	}

	say(`\n${styleText(['bold', 'cyan'], 'Nuxt AI starter')} ${styleText('dim', `← ${args.template}`)}`)
	const { dir: source, cleanup } = await getTemplate(args.template)

	try {
		if (!existing) {
			mkdirSync(target, { recursive: true })
			// Git first, so the wizard can install the pre-commit hook.
			if (args.git && !insideGitRepo(target) && run('git', ['init', '-q', '-b', 'main'], target)) {
				ok('git init')
			}
		}

		const wizardArgs = [
			'--target', target,
			...(args.config ? ['--agents-only'] : []),
			...(args.preset ? ['--preset', args.preset] : []),
			...(args.pm ? ['--pm', args.pm] : []),
			...(args.editors ? ['--editors', args.editors] : []),
			...(args.yes ? ['--yes'] : []),
			...(args.install === false ? ['--no-install'] : []),
		]
		const wizard = spawnSync(process.execPath, [join(source, 'ai', 'setup', 'index.mjs'), ...wizardArgs], {
			cwd: target,
			stdio: 'inherit',
			env: { ...process.env, ...(existing ? {} : { NUXT_AI_STARTER_DIR: folder }) },
		})
		if (wizard.status !== 0) {
			const again = existing ? `npx create-nuxt-ai-starter@latest ${args.config ? '--config' : '--update'}` : `npm create nuxt-ai-starter@latest ${folder} -- --force`
			say(styleText('yellow', `\nSetup didn't finish. Try again with: ${again}`))
			process.exitCode = wizard.status ?? 1
		}
	}
	finally {
		cleanup()
	}
}

// A local folder is used as it is (handy when working on the template); anything else is downloaded.
async function getTemplate(source) {
	if (existsSync(resolve(source, 'ai', 'setup', 'index.mjs'))) {
		return { dir: resolve(source), cleanup: () => {} }
	}
	const dir = mkdtempSync(join(tmpdir(), 'nuxt-ai-starter-'))
	await downloadTemplate(source, { dir, force: true })
	ok(`Template downloaded ${styleText('dim', '(temporary copy, removed when done)')}`)
	return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) }
}

async function askFolder() {
	if (!stdin.isTTY) {
		return 'nuxt-app'
	}
	const rl = createInterface({ input: stdin, output: stdout })
	const answer = (await rl.question(`${styleText(['bold', 'cyan'], '◆')} Project folder ${styleText('dim', '[nuxt-app]')} `)).trim()
	rl.close()
	return answer || 'nuxt-app'
}

function insideGitRepo(dir) {
	return spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: dir, stdio: 'ignore' }).status === 0
}

function run(command, commandArgs, cwd) {
	return spawnSync(command, commandArgs, { cwd, stdio: 'ignore' }).status === 0
}

main().catch((error) => {
	say(styleText('red', `\n✗ ${error.message}`))
	process.exitCode = 1
})

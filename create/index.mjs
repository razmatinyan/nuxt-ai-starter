#!/usr/bin/env node
// Creates a project from the Nuxt AI starter, then runs its setup wizard in the new folder.
//
//   npm create nuxt-ai-starter@latest my-app
//   pnpm create nuxt-ai-starter my-app
//   npm create nuxt-ai-starter@latest my-app -- --preset saas --pm pnpm --yes
//
// Options for this command: --template <giget source>, --force, --no-git, --help.
// Wizard options are passed through: --preset, --pm, --yes, --no-install.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline/promises'
import { parseArgs, styleText } from 'node:util'
import { downloadTemplate } from 'giget'

const DEFAULT_TEMPLATE = 'gh:razmatinyan/nuxt-ai-starter'
// Files that only make sense in the template repository itself.
const TEMPLATE_ONLY = ['create']

const { values: args, positionals } = parseArgs({
	allowPositionals: true,
	allowNegative: true,
	options: {
		template: { type: 'string', short: 't', default: DEFAULT_TEMPLATE },
		force: { type: 'boolean', short: 'f', default: false },
		git: { type: 'boolean', default: true },
		help: { type: 'boolean', short: 'h', default: false },
		// Passed through to the setup wizard.
		preset: { type: 'string' },
		pm: { type: 'string' },
		yes: { type: 'boolean', short: 'y' },
		install: { type: 'boolean' },
	},
})

const say = text => stdout.write(`${text}\n`)

if (args.help) {
	say(`Usage: npm create nuxt-ai-starter@latest [folder] -- [options]

  --template, -t <source>  giget source (default: ${DEFAULT_TEMPLATE}; add #branch for another branch)
  --force, -f              use a folder that isn't empty
  --no-git                 don't run git init

Setup wizard options:
  --preset <name>          minimal | saas | content | custom
  --pm <name>              pnpm | npm
  --yes, -y                accept defaults without asking
  --no-install             write files only`)
	process.exit(0)
}

async function main() {
	const folder = positionals[0] ?? await askFolder()
	const target = resolve(folder)
	if (existsSync(target) && readdirSync(target).length > 0 && !args.force) {
		throw new Error(`${folder} is not empty. Pick another folder or pass --force.`)
	}

	say(`\n${styleText(['bold', 'cyan'], 'Nuxt AI starter')} ${styleText('dim', `← ${args.template}`)}`)
	await downloadTemplate(args.template, { dir: target, force: args.force, forceClean: false })
	for (const file of TEMPLATE_ONLY) {
		rmSync(resolve(target, file), { recursive: true, force: true })
	}
	say(`${styleText('green', '✓')} Downloaded into ${relative(process.cwd(), target) || '.'}`)

	// Git first, so the wizard can install the pre-commit hook.
	if (args.git && !insideGitRepo(target) && run('git', ['init', '-q', '-b', 'main'], target)) {
		say(`${styleText('green', '✓')} git init`)
	}

	const wizardArgs = [
		...(args.preset ? ['--preset', args.preset] : []),
		...(args.pm ? ['--pm', args.pm] : []),
		...(args.yes ? ['--yes'] : []),
		...(args.install === false ? ['--no-install'] : []),
	]
	const wizard = spawnSync(process.execPath, ['ai/setup/index.mjs', ...wizardArgs], {
		cwd: target,
		stdio: 'inherit',
		env: { ...process.env, NUXT_AI_STARTER_DIR: folder },
	})
	if (wizard.status !== 0) {
		say(styleText('yellow', `\nSetup didn't finish. Run it again from the project folder: cd ${folder} && node ai/setup/index.mjs`))
		process.exit(wizard.status ?? 1)
	}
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
	return spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: existsSync(dir) ? dir : process.cwd(), stdio: 'ignore' }).status === 0
}

function run(command, commandArgs, cwd) {
	return spawnSync(command, commandArgs, { cwd, stdio: 'ignore' }).status === 0
}

main().catch((error) => {
	say(styleText('red', `\n✗ ${error.message}`))
	process.exit(1)
})

#!/usr/bin/env node
// Setup wizard for the Nuxt AI starter.
//
//   node ai/setup/index.mjs                 full setup (asks everything, installs packages)
//   node ai/setup/index.mjs --agents-only   only regenerate AI agent files from ai.config.json (no installs)
//   node ai/setup/index.mjs --yes           accept defaults / the saved config without asking
//   node ai/setup/index.mjs --preset saas   start from a preset (minimal | saas | content | custom)
//   node ai/setup/index.mjs --pm npm        package manager (pnpm | npm) without asking
//   node ai/setup/index.mjs --no-install    write files but don't install packages
//   node ai/setup/index.mjs --force         rewrite nuxt.config.ts and app.vue even if they exist
import { execSync, spawnSync } from 'node:child_process'
import { basename } from 'node:path'
import { parseArgs } from 'node:util'
import {
	agentDefaults, agentTools, auth, commentPolicies, database, extraGroups, extras, orm, presets, ui, verifyPolicies,
} from './catalog.mjs'
import { closePrompts, color, confirm, heading, multiselect, select, text } from './prompts.mjs'
import { resolveStack, stackSummary } from './resolve.mjs'
import { generateApp, writeFinalConfig } from './generate-app.mjs'
import { generateAgents } from './generate-agents.mjs'
import { ROOT, pm, readJson, writeJson } from './utils.mjs'

const { values: args } = parseArgs({
	options: {
		'agents-only': { type: 'boolean', default: false },
		'yes': { type: 'boolean', short: 'y', default: false },
		'preset': { type: 'string' },
		'pm': { type: 'string' },
		'install': { type: 'boolean', default: true },
		'force': { type: 'boolean', default: false },
	},
	allowNegative: true,
})
const shouldInstall = args.install

const CONFIG_VERSION = 1

async function main() {
	const saved = readJson('ai.config.json', null)
	process.stdout.write(`\n${color.title('Nuxt AI starter')} ${color.dim(args['agents-only'] ? '— agent configuration' : '— setup')}\n`)

	let config
	if (args['agents-only']) {
		if (!saved) {
			throw new Error('ai.config.json not found. Run the full setup first: node ai/setup/index.mjs')
		}
		config = args.yes ? saved : { ...saved, agent: await askAgent(saved.agent) }
	}
	else {
		if (saved?.setupDone && !args.force && !args.yes) {
			process.stdout.write(color.warn('\nSetup already ran. Re-running installs the new choices but keeps nuxt.config.ts and app files you may have edited (use --force to rewrite them).\n'))
			if (!(await confirm('Continue?', false))) {
				return
			}
		}
		config = args.yes ? defaultsFrom(saved) : await askAll(saved)
	}

	const stack = resolveStack(config)
	writeJson('ai.config.json', config)

	if (!args['agents-only']) {
		heading('Writing app files')
		list(generateApp(config, stack, { force: args.force }))
	}
	heading('Writing AI agent files')
	list(generateAgents(config, stack))

	if (!args['agents-only']) {
		// nuxt.config.ts and package.json scripts are written after installing, so `nuxt prepare` and other
		// postinstall steps never see modules or CLIs that aren't installed yet.
		if (shouldInstall) {
			install(config, stack)
		}
		heading('Writing nuxt.config.ts and scripts')
		list(writeFinalConfig(config, stack, { force: args.force }))
		if (shouldInstall) {
			finish(config)
			config.setupDone = true
			writeJson('ai.config.json', config)
		}
		else {
			const p = pm(config.packageManager)
			const add = [stack.deps.length && `${p.add} ${stack.deps.join(' ')}`, stack.devDeps.length && `${p.addDev} ${stack.devDeps.join(' ')}`].filter(Boolean)
			process.stdout.write(color.dim(`\nSkipped installing. Run: ${add.join(' && ') || p.install}\n`))
		}
	}

	if (args['agents-only']) {
		heading('Done')
		process.stdout.write('  Agent files regenerated from ai.config.json. Commit them so the whole team gets the change.\n\n')
		return
	}
	done(config, stack)
}

function defaultsFrom(saved) {
	if (args.pm && !['pnpm', 'npm'].includes(args.pm)) {
		throw new Error(`--pm must be pnpm or npm, got "${args.pm}"`)
	}
	const packageManager = args.pm ?? saved?.packageManager ?? detectPackageManager()
	const preset = presets[args.preset ?? 'saas'] ?? presets.saas
	return {
		version: CONFIG_VERSION,
		packageManager,
		packageManagerVersion: (!args.pm && saved?.packageManagerVersion) || versionOf(packageManager),
		project: saved?.project ?? { name: basename(ROOT), siteUrl: 'http://localhost:3000' },
		modules: saved?.modules ?? structuredClone(preset.modules),
		docker: saved?.docker ?? { ...preset.docker },
		agent: { ...agentDefaults, ...saved?.agent },
		setupDone: saved?.setupDone ?? false,
	}
}

async function askAll(saved) {
	const base = defaultsFrom(saved)

	const packageManager = args.pm ?? await select('Package manager', { pnpm: { label: 'pnpm', hint: 'recommended' }, npm: { label: 'npm' } }, base.packageManager)
	const name = await text('Project name', base.project.name)

	const presetKey = args.preset ?? await select('Start from a preset', presets, saved ? 'custom' : 'saas')
	let modules = saved && presetKey === 'custom' ? structuredClone(saved.modules) : structuredClone(presets[presetKey].modules)
	let docker = saved && presetKey === 'custom' ? { ...saved.docker } : { ...presets[presetKey].docker }

	if (presetKey !== 'custom') {
		heading(`Preset: ${presets[presetKey].label}`)
		stackSummary({ modules }).forEach(line => process.stdout.write(`  ${line}\n`))
	}
	if (presetKey === 'custom' || await confirm('Customize modules?', false)) {
		modules = await askModules(modules)
		docker = await askDocker(modules, docker)
	}

	const needsSite = modules.extras.some(key => extras[key]?.site)
	const siteUrl = needsSite ? await text('Production site URL (for SEO / llms.txt)', base.project.siteUrl) : base.project.siteUrl
	const agent = await askAgent(base.agent)

	return {
		...base,
		packageManager,
		packageManagerVersion: versionOf(packageManager),
		project: { name: slug(name), siteUrl },
		modules,
		docker,
		agent,
	}
}

async function askModules(current) {
	const modules = { ...current }
	modules.ui = await select('UI', ui, current.ui)
	modules.auth = await select('Authentication', auth, current.auth)
	const dbDefault = modules.auth === 'supabase' && current.database === 'none' ? 'supabase' : current.database
	modules.database = await select('Database', database, dbDefault)
	if (['postgresql', 'sqlite'].includes(modules.database)) {
		const toolkits = modules.database === 'postgresql' ? orm : Object.fromEntries(Object.entries(orm).filter(([, option]) => !option.postgresOnly))
		modules.orm = await select('Database toolkit', toolkits, current.orm in toolkits ? current.orm : 'drizzle')
	}
	modules.redis = await confirm('Redis (KV storage + cache)?', current.redis)

	const provided = new Set(ui[modules.ui]?.provides ?? [])
	const chosen = []
	for (const [group, label] of Object.entries(extraGroups)) {
		const options = Object.fromEntries(Object.entries(extras).filter(([key, option]) => option.group === group && !provided.has(key)))
		chosen.push(...await multiselect(label, options, current.extras.filter(key => key in options)))
	}
	modules.extras = chosen
	return modules
}

async function askDocker(modules, current) {
	const hasServices = modules.database === 'postgresql' || modules.redis
	heading('Docker')
	const services = hasServices ? await confirm('docker compose for local PostgreSQL/Redis?', true) : false
	const production = await confirm('Production Dockerfile?', current.production)
	return { services, production }
}

async function askAgent(current) {
	const agent = { ...agentDefaults, ...current }
	heading('AI agent rules')
	agent.tools = await multiselect('Which AI tools does the team use?', agentTools, agent.tools)
	agent.comments = await select('Code comments written by agents', commentPolicies, agent.comments)
	agent.verify = await select('When should agents run typecheck and build?', verifyPolicies, agent.verify)
	agent.targetedTests = await confirm('Allow agents to run the tests for the code they changed (once) without asking?', agent.targetedTests)
	agent.coAuthor = await confirm('Add an AI co-author line to commits and PRs?', agent.coAuthor)
	agent.decisionDocs = await confirm('Ask agents to record architecture decisions in docs/decisions/?', agent.decisionDocs)
	agent.playwrightMcp = await confirm('Add the Playwright MCP server (lets agents open the app in a browser)?', agent.playwrightMcp)
	return agent
}

function install(config, stack) {
	const p = pm(config.packageManager)
	heading(`Installing with ${p.name}`)
	run(p.install)
	if (stack.deps.length) {
		run(`${p.add} ${stack.deps.join(' ')}`)
	}
	if (stack.devDeps.length) {
		run(`${p.addDev} ${stack.devDeps.join(' ')}`)
	}
	for (const command of stack.postInstall) {
		run(p.exec(command), { optional: true })
	}
}

function finish(config) {
	const p = pm(config.packageManager)
	run(p.run('postinstall'), { optional: true })
	run(p.run('lint:fix'), { optional: true })
	if (spawnSync('git', ['rev-parse', '--git-dir'], { cwd: ROOT, stdio: 'ignore' }).status === 0) {
		run('node ai/setup/git-hooks.mjs', { optional: true })
	}
}

function run(command, { optional = false } = {}) {
	process.stdout.write(color.dim(`\n$ ${command}\n`))
	const result = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true })
	if (result.status !== 0) {
		if (optional) {
			process.stdout.write(color.warn(`  (failed, continuing: ${command})\n`))
			return
		}
		const hint = command.startsWith('pnpm')
			? '\nIf pnpm reported "Ignored build scripts", review them with `pnpm approve-builds`, then run setup again.'
			: ''
		throw new Error(`Command failed: ${command}${hint}`)
	}
}

function done(config, stack) {
	const p = pm(config.packageManager)
	const steps = stack.nextSteps.map(step => step.replaceAll('{dlx}', p.dlx))
	heading('Done')
	stackSummary(config).forEach(line => process.stdout.write(`  ${line}\n`))
	process.stdout.write(`\n  ${color.bold('Next')}\n`)
	// Set by `npm create nuxt-ai-starter`, which runs the wizard from outside the project folder.
	if (process.env.NUXT_AI_STARTER_DIR) {
		process.stdout.write(`  • Go to the project: cd ${process.env.NUXT_AI_STARTER_DIR}\n`)
	}
	if (config.docker.services) {
		process.stdout.write(`  • Start local services: ${p.run('services:up')}\n`)
	}
	process.stdout.write(`  • Start the app: ${p.run('dev')}\n`)
	for (const step of steps) {
		process.stdout.write(`  • ${step}\n`)
	}
	if (config.agent.tools.includes('codex')) {
		process.stdout.write('  • Codex: trust this project, then approve the format hook with /hooks\n')
	}
	process.stdout.write(`  • Change agent rules later: ${p.run('ai:config')}\n  • Team guide: docs/ai-workflow.md\n\n`)
	if (config.agent.tools.length === 0) {
		process.stdout.write(color.warn('  No AI tools selected: only AGENTS.md was written.\n'))
	}
}

function list(files) {
	for (const file of files) {
		process.stdout.write(`  ${color.ok('✓')} ${file}\n`)
	}
}

function detectPackageManager() {
	const agent = process.env.npm_config_user_agent ?? ''
	if (agent.startsWith('npm')) {
		return 'npm'
	}
	return versionOf('pnpm') ? 'pnpm' : 'npm'
}

function versionOf(name) {
	try {
		return execSync(`${name} --version`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
	}
	catch {
		return undefined
	}
}

function slug(name) {
	return name.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'nuxt-app'
}

main()
	.catch((error) => {
		process.stdout.write(color.err(`\n✗ ${error.message}\n`))
		process.exitCode = 1
	})
	.finally(closePrompts)

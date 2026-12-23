#!/usr/bin/env node
// Setup wizard for the Nuxt AI starter. Usually started by `npm create nuxt-ai-starter`.
//
//   node ai/setup/index.mjs                   set up this folder (a downloaded copy of the template)
//   node ai/setup/index.mjs --target ../app   set up another folder from this template
//   --agents-only    only regenerate the AI agent files from ai.config.json (no installs)
//   --yes            accept defaults / the saved config without asking
//   --preset <name>  minimal | saas | content | custom
//   --pm <name>      pnpm | npm
//   --editors <list> vscode,zed,jetbrains (default: detected from the terminal or installed editors)
//   --no-install     write files but don't install packages
//   --force          rewrite nuxt.config.ts and app.vue even if they exist
import { execSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename } from 'node:path'
import { parseArgs } from 'node:util'
import {
	agentBehaviour, agentDefaults, agentExtras, agentTools, auth, commentPolicies, databaseChoices, editors, extraGroups, extras, presets, ui,
} from './catalog.mjs'
import { closePrompts, color, heading, multiselect, select, step, text } from './prompts.mjs'
import { resolveStack, stackSummary } from './resolve.mjs'
import { generateApp, writeFinalConfig, writePnpmWorkspace } from './generate-app.mjs'
import { generateAgents } from './generate-agents.mjs'
import { detectEditors, generateEditors, parseEditors } from './generate-editors.mjs'
import {
	copySkeleton, getTarget, isInPlace, path, pm, readJson, removeTemplateOnly, setStripComments, setTarget, writeJson,
} from './utils.mjs'

const { values: args } = parseArgs({
	options: {
		'target': { type: 'string' },
		'agents-only': { type: 'boolean', default: false },
		'yes': { type: 'boolean', short: 'y', default: false },
		'preset': { type: 'string' },
		'pm': { type: 'string' },
		'editors': { type: 'string' },
		'install': { type: 'boolean', default: true },
		'force': { type: 'boolean', default: false },
	},
	allowNegative: true,
})

const CONFIG_VERSION = 2

async function main() {
	if (args.target) {
		setTarget(args.target)
	}
	guardTemplateRepo()
	const saved = readJson('ai.config.json', null)
	process.stdout.write(`\n${color.title('Nuxt AI starter')} ${color.dim(args['agents-only'] ? '— agent configuration' : '— setup')}\n`)

	let config
	if (args['agents-only']) {
		if (!saved) {
			throw new Error('ai.config.json not found in this folder. Set the project up first.')
		}
		const editors = editorsFrom(saved)
		config = args.yes ? { ...saved, agent: { ...agentDefaults, ...saved.agent }, editors } : { ...saved, ...await askTools(saved.agent, editors, 1, 1) }
	}
	else {
		config = args.yes ? defaultsFrom(saved) : await askAll(saved)
	}
	setStripComments(config.agent.comments === 'none')

	const stack = resolveStack(config)
	const freshProject = !existsSync(path('package.json'))
	if (!args['agents-only'] && freshProject) {
		heading('Copying the app skeleton')
		process.stdout.write(`  ${color.ok('✓')} ${copySkeleton().length} files\n`)
	}
	writeJson('ai.config.json', config)

	if (!args['agents-only']) {
		heading('Writing app files')
		list(generateApp(config, stack, { force: args.force }))
	}
	heading('Writing AI agent files')
	list(generateAgents(config, stack))
	heading('Writing editor settings')
	list(generateEditors(config))

	if (args['agents-only']) {
		if (writePnpmWorkspace(config)) {
			list(['pnpm-workspace.yaml (create-nuxt-ai-starter exempt from the minimum release age)'])
		}
		heading('Done')
		process.stdout.write('  Agent files regenerated from ai.config.json. Commit them so the whole team gets the change.\n\n')
		return
	}

	// nuxt.config.ts and package.json scripts are written after installing, so `nuxt prepare` and other
	// postinstall steps never see modules or CLIs that aren't installed yet.
	if (args.install) {
		install(config, stack)
	}
	heading('Writing nuxt.config.ts and scripts')
	list(writeFinalConfig(config, stack, { force: args.force }))
	if (args.install) {
		finish(config)
		config.setupDone = true
		writeJson('ai.config.json', config)
	}
	else {
		const p = pm(config.packageManager)
		const add = [stack.deps.length && `${p.add} ${stack.deps.join(' ')}`, stack.devDeps.length && `${p.addDev} ${stack.devDeps.join(' ')}`].filter(Boolean)
		process.stdout.write(color.dim(`\nSkipped installing. Run: ${add.join(' && ') || p.install}\n`))
	}
	if (isInPlace()) {
		list(removeTemplateOnly())
	}
	done(config, stack)
}

// Running in place inside the template repository would delete its own tooling (ai/, create/).
function guardTemplateRepo() {
	if (!isInPlace() || args['agents-only']) {
		return
	}
	const origin = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: getTarget(), encoding: 'utf8' }).stdout ?? ''
	if (origin.includes('razmatinyan/nuxt-ai-starter')) {
		throw new Error('This is the template repository itself. Set up a copy instead, e.g. node ai/setup/index.mjs --target ../my-app')
	}
}

// Projects set up before the editor choice existed got VS Code settings; keep those.
function editorsFrom(saved) {
	if (args.editors) {
		return parseEditors(args.editors)
	}
	return saved?.editors ?? (saved?.setupDone ? ['vscode'] : detectEditors())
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
		project: saved?.project ?? { name: slug(basename(getTarget())), siteUrl: 'http://localhost:3000' },
		modules: saved?.modules ?? structuredClone(preset.modules),
		docker: saved?.docker ?? { ...preset.docker },
		agent: { ...agentDefaults, ...saved?.agent },
		editors: editorsFrom(saved),
		setupDone: saved?.setupDone ?? false,
	}
}

async function askAll(saved) {
	const base = defaultsFrom(saved)
	if (saved?.setupDone) {
		process.stdout.write(color.warn('\nThis project is already set up. New choices are installed; files you may have edited are kept (use --force to rewrite nuxt.config.ts and app.vue).\n'))
	}

	// Step 1: the decisions that shape the project.
	step(1, 3, 'Project', 'one pick each')
	const packageManager = args.pm ?? await select('Package manager', { pnpm: { label: 'pnpm', hint: 'recommended' }, npm: { label: 'npm' } }, base.packageManager)
	const presetKey = args.preset ?? await select('Starting point', presets, saved ? 'custom' : 'saas')
	const start = presetKey === 'custom' && saved ? { modules: saved.modules, docker: saved.docker } : presets[presetKey]
	const modules = structuredClone(start.modules)
	modules.ui = await select('UI', ui, modules.ui)
	modules.auth = await select('Authentication', auth, modules.auth)
	const dbKey = await select('Database', databaseChoices, databaseKey(modules))
	Object.assign(modules, databaseFromKey(dbKey, modules.orm))

	// Step 2: everything optional, in one grouped list.
	step(2, 3, 'Features', 'pre-selected from your starting point')
	const provided = new Set(ui[modules.ui]?.provides ?? [])
	const groups = Object.entries(extraGroups).map(([group, title]) => ({
		title,
		options: Object.fromEntries(Object.entries(extras).filter(([key, option]) => option.group === group && !option.always && !provided.has(key))),
	}))
	groups.push({
		title: 'Infrastructure',
		options: {
			'redis': { label: 'Redis', hint: 'KV storage + cache' },
			'docker-compose': { label: 'docker compose', hint: 'local PostgreSQL / Redis (when chosen)' },
			'dockerfile': { label: 'Production Dockerfile' },
		},
	})
	const defaults = [
		...modules.extras,
		...(modules.redis ? ['redis'] : []),
		...(start.docker.services ? ['docker-compose'] : []),
		...(start.docker.production ? ['dockerfile'] : []),
	]
	const features = new Set(await multiselect('Features', groups, defaults))
	modules.extras = Object.keys(extras).filter(key => features.has(key))
	modules.redis = features.has('redis')
	const docker = {
		services: features.has('docker-compose') && (modules.database === 'postgresql' || modules.redis),
		production: features.has('dockerfile'),
	}

	const needsSite = modules.extras.some(key => extras[key]?.site)
	const siteUrl = needsSite ? await text('Production site URL (SEO, llms.txt)', base.project.siteUrl) : base.project.siteUrl

	// Step 3: how AI agents work in the project, and the editors to write settings for.
	const { agent, editors: chosenEditors } = await askTools(base.agent, base.editors, 3, 3)

	return {
		...base,
		packageManager,
		packageManagerVersion: versionOf(packageManager),
		project: { name: base.project.name, siteUrl },
		modules,
		docker,
		agent,
		editors: chosenEditors,
	}
}

async function askTools(current, currentEditors, index, total) {
	const agent = { ...agentDefaults, ...current }
	step(index, total, 'AI agents and editors', 'tools, what agents may do without asking, editor settings')
	const defaults = [
		...agent.tools,
		...currentEditors.map(key => `editor:${key}`),
		...(agent.verify === 'after-feature' ? ['verify-after-feature'] : []),
		...(agent.targetedTests ? ['targeted-tests'] : []),
		...(agent.coAuthor ? ['co-author'] : []),
		...(agent.decisionDocs ? ['decision-docs'] : []),
		...(agent.playwrightMcp ? ['playwright-mcp'] : []),
	]
	const picked = new Set(await multiselect('AI tools and agent rules', [
		{ title: 'AI tools the team uses', options: agentTools },
		{ title: 'Agents may, without asking', options: agentBehaviour },
		{ title: 'Extras', options: agentExtras },
		{ title: 'Editors the team uses (ESLint fix on save)', options: Object.fromEntries(Object.entries(editors).map(([key, option]) => [`editor:${key}`, option])) },
	], defaults))
	agent.tools = Object.keys(agentTools).filter(key => picked.has(key))
	agent.verify = picked.has('verify-after-feature') ? 'after-feature' : 'on-request'
	agent.targetedTests = picked.has('targeted-tests')
	agent.coAuthor = picked.has('co-author')
	agent.decisionDocs = picked.has('decision-docs')
	agent.playwrightMcp = picked.has('playwright-mcp')
	agent.comments = await select('Code comments (in agent code and generated files)', commentPolicies, agent.comments)
	return { agent, editors: Object.keys(editors).filter(key => picked.has(`editor:${key}`)) }
}

function databaseKey(modules) {
	if (modules.database === 'postgresql' || modules.database === 'sqlite') {
		const key = `${modules.database}:${modules.orm}`
		return key in databaseChoices ? key : `${modules.database}:drizzle`
	}
	return modules.database
}

function databaseFromKey(key, currentOrm) {
	const [database, orm] = key.split(':')
	return { database, orm: orm ?? currentOrm }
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
	if (spawnSync('git', ['rev-parse', '--git-dir'], { cwd: getTarget(), stdio: 'ignore' }).status === 0) {
		run(p.exec('simple-git-hooks'), { optional: true })
	}
}

function run(command, { optional = false } = {}) {
	process.stdout.write(color.dim(`\n$ ${command}\n`))
	const result = spawnSync(command, { cwd: getTarget(), stdio: 'inherit', shell: true })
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
	const steps = stack.nextSteps.map(item => item.replaceAll('{dlx}', p.dlx))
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
	for (const item of steps) {
		process.stdout.write(`  • ${item}\n`)
	}
	if (config.editors?.includes('jetbrains')) {
		process.stdout.write('  • WebStorm: Settings → JavaScript → Code Quality Tools → ESLint → Automatic configuration + Run eslint --fix on save\n')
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
		process.stdout.write(error.cancelled ? color.warn('\nCancelled.\n') : color.err(`\n✗ ${error.message}\n`))
		process.exitCode = error.cancelled ? 130 : 1
	})
	.finally(closePrompts)

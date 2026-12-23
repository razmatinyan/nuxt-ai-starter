// Writes the Nuxt app side: nuxt.config.ts, package.json fields, module files, env, Docker, CI.
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { path, pm, readJson, toJs, write, writeJson } from './utils.mjs'
import { agentTools, ui } from './catalog.mjs'
import { stackSummary } from './resolve.mjs'

const STYLE = { indent: 'tab', quotes: 'single', semi: false }

export function generateApp(config, stack, { force = false } = {}) {
	const p = pm(config.packageManager)
	const written = []
	const track = (file, didWrite = true) => didWrite && written.push(file)

	// The template's own app.vue is replaced on first setup (e.g. to add <UApp>); later runs keep your edits.
	const keepEdited = !force && Boolean(config.setupDone)
	track('app/app.vue', write('app/app.vue', appVue(stack), { once: keepEdited }))
	track('app/pages/index.vue', write('app/pages/index.vue', indexPage(config, p), { once: keepEdited }))

	for (const [file, content] of Object.entries(stack.files)) {
		const body = typeof content === 'function' ? content({ config, stack, pm: p }) : content
		if (write(file, body, { once: true })) {
			written.push(file)
		}
		else if (typeof content === 'function' && readFileSync(path(file), 'utf8').trim() !== body.trim()) {
			// Variant files depend on other choices (e.g. Lenis + GSAP); an existing one may need the new wiring.
			written.push(`${file} (kept yours; it differs from what the current choices would generate)`)
		}
	}
	for (const file of stack.removes) {
		if (existsSync(path(file))) {
			rmSync(path(file), { recursive: true, force: true })
			written.push(`${file} (removed)`)
		}
	}
	if (!stack.removes.includes('public/robots.txt')) {
		track('public/robots.txt', write('public/robots.txt', 'User-Agent: *\nDisallow:\n', { once: true }))
	}

	track('README.md', write('README.md', projectReadme(config), { once: keepEdited }))
	track('eslint.config.mjs', write('eslint.config.mjs', eslintConfig(stack), { once: keepEdited }))
	track('.gitignore', appendGitignore(stack.gitignore))

	track('.env.example', write('.env.example', envExample(stack)))
	track('.env', write('.env', envLocal(config, stack), { once: true }))

	track('compose.yaml', writeOrRemove('compose.yaml', compose(config)))
	track('Dockerfile', writeOrRemove('Dockerfile', config.docker.production ? dockerfile(config) : null))
	track('.dockerignore', writeOrRemove('.dockerignore', config.docker.production ? DOCKERIGNORE : null))

	track('.github/workflows/ci.yml', write('.github/workflows/ci.yml', ciWorkflow(config, stack)))

	track('pnpm-workspace.yaml', writePnpmWorkspace(config))
	return written.filter(Boolean)
}

/**
 * pnpm skips versions newer than its minimum release age, so right after a release `pnpm dlx …@latest`
 * (ai:config, ai:update) would run an older create-nuxt-ai-starter. Only that package is exempted.
 * Also run on `ai:config`, so projects created before this setting get it.
 */
export function writePnpmWorkspace(config) {
	if (config.packageManager !== 'pnpm') {
		return false
	}
	if (!existsSync(path('pnpm-workspace.yaml'))) {
		return write('pnpm-workspace.yaml', PNPM_WORKSPACE)
	}
	const current = readFileSync(path('pnpm-workspace.yaml'), 'utf8').replace(/\r\n/g, '\n')
	if (/^\s*-\s*['"]?create-nuxt-ai-starter['"]?\s*$/m.test(current)) {
		return false
	}
	const next = /^minimumReleaseAgeExclude:\s*$/m.test(current)
		? current.replace(/^minimumReleaseAgeExclude:\s*$/m, 'minimumReleaseAgeExclude:\n  - create-nuxt-ai-starter')
		: `${current.trimEnd()}\n\n${RELEASE_AGE_EXCLUDE}`
	return write('pnpm-workspace.yaml', next, { keepComments: true })
}

// Written after installing: a postinstall script or nuxt.config module must not run before its package exists.
export function writeFinalConfig(config, stack, { force = false } = {}) {
	const written = write('nuxt.config.ts', nuxtConfig(config, stack), { once: !force && Boolean(config.setupDone) })
	return [
		updatePackageJson(config, stack) && 'package.json (scripts)',
		written ? 'nuxt.config.ts' : 'nuxt.config.ts (kept your edited file; use --force to rewrite)',
	].filter(Boolean)
}

function eslintConfig(stack) {
	const ignores = stack.eslintIgnores.length ? `{ ignores: [${stack.eslintIgnores.map(item => `'${item}'`).join(', ')}] }` : ''
	return `// @ts-check
// ESLint is the only formatter in this project. Style options live in nuxt.config.ts → eslint.config.
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(${ignores})
`
}

function appendGitignore(lines) {
	if (!lines.length) {
		return false
	}
	const current = existsSync(path('.gitignore')) ? readFileSync(path('.gitignore'), 'utf8') : ''
	const missing = lines.filter(line => !current.split('\n').includes(line))
	if (!missing.length) {
		return false
	}
	return write('.gitignore', `${current.trimEnd()}\n\n${missing.join('\n')}\n`)
}

function writeOrRemove(file, content) {
	if (content) {
		return write(file, content)
	}
	if (existsSync(path(file))) {
		rmSync(path(file))
	}
	return false
}

function nuxtConfig(config, stack) {
	const body = {
		modules: ['@nuxt/eslint', ...stack.modules],
		devtools: { enabled: true },
	}
	if (stack.css.length) {
		body.css = stack.css
	}
	if (stack.site) {
		body.site = { url: config.project.siteUrl, name: config.project.name }
	}
	body.compatibilityDate = '2025-07-15'
	if (stack.tailwind) {
		body.vite = { plugins: [{ __raw: 'tailwindcss()' }] }
	}
	body.eslint = {
		config: {
			stylistic: STYLE,
			formatters: { css: true, html: true },
		},
	}
	Object.assign(body, stack.config)

	const imports = stack.tailwind ? 'import tailwindcss from \'@tailwindcss/vite\'\n\n' : ''
	const literal = toJs(body).replace(
		/(\t+)stylistic:/,
		'$1// The only formatter: editors, AI agent hooks and the pre-commit hook all use these rules.\n$1stylistic:',
	)
	return `${imports}// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig(${literal})
`
}

function updatePackageJson(config, stack) {
	const pkg = readJson('package.json', {})
	const { packageManagerVersion } = config
	pkg.name = config.project.name
	pkg.type = 'module'
	pkg.private = true
	pkg.engines = { node: '>=24' }
	if (packageManagerVersion) {
		pkg.packageManager = `${config.packageManager}@${packageManagerVersion}`
	}
	else {
		delete pkg.packageManager
	}
	pkg.scripts = {
		'dev': 'nuxt dev',
		'build': 'nuxt build',
		'generate': 'nuxt generate',
		'preview': 'nuxt preview',
		'postinstall': 'nuxt prepare',
		'prepare': 'simple-git-hooks',
		'lint': 'eslint .',
		'lint:fix': 'eslint . --fix',
		'typecheck': 'nuxt typecheck',
		...stack.scripts,
		...(config.docker.services ? { 'services:up': 'docker compose up -d', 'services:down': 'docker compose down' } : {}),
		// The wizard isn't kept in the project; these run the latest create-nuxt-ai-starter from npm.
		'ai:config': `${pm(config.packageManager).create} --config`,
		'ai:update': `${pm(config.packageManager).create} --update`,
	}
	pkg['simple-git-hooks'] = { 'pre-commit': 'node node_modules/lint-staged/bin/lint-staged.js' }
	pkg['lint-staged'] = { '*.{js,mjs,cjs,ts,mts,cts,vue,css,scss,html}': 'eslint --fix' }
	return writeJson('package.json', pkg)
}

function projectReadme(config) {
	const p = pm(config.packageManager)
	const rows = [
		['Start the app', p.run('dev')],
		...(config.docker.services ? [['Local PostgreSQL/Redis', p.run('services:up')]] : []),
		['Lint / fix formatting', `${p.run('lint')} / ${p.run('lint:fix')}`],
		['Typecheck', p.run('typecheck')],
		['Build', p.run('build')],
		['Change AI agent rules', p.run('ai:config')],
		['Add modules or features', p.run('ai:update')],
	]
	const table = rows.map(([task, command]) => `| ${task} | ${command.split(' / ').map(part => `\`${part}\``).join(' / ')} |`)
	return [
		`# ${config.project.name}`,
		'',
		'Nuxt 4 app set up with [create-nuxt-ai-starter](https://github.com/razmatinyan/nuxt-ai-starter) for AI-assisted development.',
		'',
		...stackSummary(config).map(line => `- ${line}`),
		'',
		'| Task | Command |',
		'| --- | --- |',
		...table,
		'',
		'AI agents follow [AGENTS.md](AGENTS.md). The team guide is [docs/ai-workflow.md](docs/ai-workflow.md).',
		'',
	].join('\n')
}

function appVue(stack) {
	const inner = '<NuxtRouteAnnouncer />\n<NuxtPage />'
	const content = stack.appWrapper
		? `<${stack.appWrapper}>\n${indent(inner, 1)}\n</${stack.appWrapper}>`
		: inner
	return `<template>\n${indent(content, 1)}\n</template>\n`
}

/** The welcome page: what was set up, where to start, and the commands. Plain scoped CSS, so it works with any UI choice. */
function indexPage(config, p) {
	const stack = stackSummary(config).map(line => line.split(/: (.*)/s).slice(0, 2))
	const agents = config.agent.tools.map(key => agentTools[key]?.label).filter(Boolean)
	if (agents.length) {
		stack.push(['AI agents', agents.join(', ')])
	}
	const links = [
		['Nuxt docs', 'https://nuxt.com/docs'],
		...(ui[config.modules.ui]?.docs ? [[`${ui[config.modules.ui].label} docs`, ui[config.modules.ui].docs]] : []),
		['Nuxt modules', 'https://nuxt.com/modules'],
		['Starter on GitHub', 'https://github.com/razmatinyan/nuxt-ai-starter'],
	]
	const commands = [
		['Lint and fix formatting', p.run('lint:fix')],
		['Typecheck', p.run('typecheck')],
		['Build for production', p.run('build')],
		['Change AI agent rules', p.run('ai:config')],
	]
	const steps = [
		['Edit this page', `Open <code>app/pages/index.vue</code>. Pages in <code>app/pages/</code> become routes, components in <code>app/components/</code> are auto-imported.`],
		['Ask your agent', `Agents follow <code>AGENTS.md</code>. Describe a feature, e.g. “add a contact page with a validated form”, and review the diff.`],
		['Add modules', `Run <code>${p.run('ai:update')}</code> to add modules or features later. It updates the config and the agent rules together.`],
	]
	const title = config.project.name.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')
	const rows = (items, render) => items.map(render).join('\n')
	return `<script setup lang="ts">
const title = '${title}'

useSeoMeta({ title })
</script>

<template>
	<main class="welcome">
		<header class="hero">
			<p class="badge">
				<span class="dot" />
				Running on Nuxt 4
			</p>
			<h1>{{ title }}</h1>
			<p class="lead">
				Your app is up. It is set up for AI-assisted development: lint, types, agent rules and skills are ready.
			</p>
		</header>

		<section aria-labelledby="steps">
			<h2 id="steps">
				Next steps
			</h2>
			<ol class="steps">
${rows(steps, ([heading, body], i) => `				<li class="card">
					<span class="number">${i + 1}</span>
					<h3>${heading}</h3>
					<p>${body}</p>
				</li>`)}
			</ol>
		</section>

		<div class="columns">
			<section aria-labelledby="stack">
				<h2 id="stack">
					Your stack
				</h2>
				<dl class="list">
${rows(stack, ([label, value]) => `					<div>
						<dt>${escapeHtml(label)}</dt>
						<dd>${escapeHtml(value)}</dd>
					</div>`)}
				</dl>
			</section>

			<section aria-labelledby="commands">
				<h2 id="commands">
					Commands
				</h2>
				<dl class="list">
${rows(commands, ([label, command]) => `					<div>
						<dt>${label}</dt>
						<dd><code>${command}</code></dd>
					</div>`)}
				</dl>
			</section>
		</div>

		<footer class="links">
${rows(links, ([label, href]) => `			<a
				href="${href}"
				target="_blank"
				rel="noopener"
			>${escapeHtml(label)} ↗</a>`)}
		</footer>
	</main>
</template>

<style scoped>
:global(body) {
	margin: 0;
}

.welcome {
	--fg: light-dark(#0f172a, #e2e8f0);
	--muted: light-dark(#475569, #94a3b8);
	--bg: light-dark(#ffffff, #020617);
	--border: light-dark(#e2e8f0, #1e293b);
	--card: light-dark(#f8fafc, #0f172a);
	--accent: #00dc82;
	--accent-text: light-dark(#047857, #34d399);
	box-sizing: border-box;
	min-height: 100vh;
	padding: 72px max(24px, calc((100% - 960px) / 2)) 48px;
	color-scheme: light dark;
	background: var(--bg);
	color: var(--fg);
	font-family: system-ui, sans-serif;
	line-height: 1.6;
}

:global(html.light) .welcome {
	color-scheme: light;
}

:global(html.dark) .welcome {
	color-scheme: dark;
}

.hero {
	margin-bottom: 56px;
}

.badge {
	display: inline-flex;
	gap: 8px;
	align-items: center;
	margin: 0 0 20px;
	padding: 4px 12px;
	border: 1px solid var(--border);
	border-radius: 999px;
	color: var(--muted);
	font-size: 14px;
}

.dot {
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--accent);
	box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 25%, transparent);
}

h1 {
	margin: 0 0 12px;
	font-size: clamp(36px, 6vw, 56px);
	font-weight: 700;
	line-height: 1.1;
	letter-spacing: -0.02em;
}

.lead {
	max-width: 620px;
	margin: 0;
	color: var(--muted);
	font-size: 18px;
}

h2 {
	margin: 0 0 16px;
	color: var(--muted);
	font-size: 13px;
	font-weight: 600;
	letter-spacing: 0.08em;
	text-transform: uppercase;
}

h3 {
	margin: 12px 0 6px;
	font-size: 17px;
	font-weight: 600;
}

section {
	margin-bottom: 48px;
}

.steps {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
	gap: 16px;
	margin: 0;
	padding: 0;
	list-style: none;
}

.card {
	padding: 20px;
	border: 1px solid var(--border);
	border-radius: 12px;
	background: var(--card);
}

.card p {
	margin: 0;
	overflow-wrap: anywhere;
	color: var(--muted);
	font-size: 15px;
}

.number {
	display: inline-grid;
	width: 28px;
	height: 28px;
	place-items: center;
	border-radius: 8px;
	background: color-mix(in srgb, var(--accent) 18%, transparent);
	color: var(--accent-text);
	font-size: 14px;
	font-weight: 700;
}

.columns {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
	gap: 0 48px;
}

.list {
	margin: 0;
	border-top: 1px solid var(--border);
}

.list div {
	display: flex;
	gap: 16px;
	justify-content: space-between;
	padding: 10px 0;
	border-bottom: 1px solid var(--border);
	font-size: 15px;
}

.list dt {
	color: var(--muted);
}

.list dd {
	min-width: 0;
	margin: 0;
	overflow-wrap: anywhere;
	text-align: right;
}

code {
	padding: 2px 6px;
	border-radius: 6px;
	background: color-mix(in srgb, var(--muted) 14%, transparent);
	font-family: ui-monospace, monospace;
	font-size: 0.875em;
}

.links {
	display: flex;
	flex-wrap: wrap;
	gap: 8px 24px;
	padding-top: 24px;
	border-top: 1px solid var(--border);
}

.links a {
	color: var(--accent-text);
	font-weight: 500;
	text-decoration: none;
}

.links a:hover {
	text-decoration: underline;
}
</style>
`
}

function escapeHtml(text) {
	return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{\{/g, '{&#123;')
}

function indent(text, level) {
	const tabs = '\t'.repeat(level)
	return text.split('\n').map(line => (line ? tabs + line : line)).join('\n')
}

function envExample(stack) {
	const lines = ['# Copy to .env and fill in. Never commit .env.', '# Server secrets must not start with NUXT_PUBLIC_.', '']
	for (const entry of stack.env) {
		if (entry.comment) {
			lines.push(`# ${entry.comment}`)
		}
		lines.push(`${entry.key}=${entry.value ?? ''}`, '')
	}
	if (stack.env.length === 0) {
		lines.push('# No environment variables needed yet.')
	}
	return lines.join('\n')
}

function envLocal(config, stack) {
	const lines = ['# Local development values. Not committed.']
	for (const entry of stack.env) {
		const isServiceUrl = ['DATABASE_URL', 'REDIS_URL'].includes(entry.key)
		if (isServiceUrl && !config.docker.services && config.modules.orm === 'nuxthub') {
			continue
		}
		if (entry.value) {
			lines.push(`${entry.key}=${entry.value}`)
		}
	}
	return lines.join('\n')
}

function compose(config) {
	const { modules, docker } = config
	const wantsPostgres = docker.services && modules.database === 'postgresql'
	const wantsRedis = docker.services && modules.redis
	if (!wantsPostgres && !wantsRedis && !docker.production) {
		return null
	}
	const services = []
	const volumes = []
	if (wantsPostgres) {
		services.push(`  postgres:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    ports:
      - '5432:5432'
    volumes:
      - postgres-data:/var/lib/postgresql
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U app -d app']
      interval: 5s
      timeout: 5s
      retries: 10`)
		volumes.push('  postgres-data:')
	}
	if (wantsRedis) {
		services.push(`  redis:
    image: redis:8-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis-data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 5s
      retries: 10`)
		volumes.push('  redis-data:')
	}
	if (docker.production) {
		const env = []
		const dependsOn = []
		if (wantsPostgres) {
			env.push('      DATABASE_URL: postgres://app:app@postgres:5432/app')
			dependsOn.push('      postgres:\n        condition: service_healthy')
		}
		if (wantsRedis) {
			env.push('      REDIS_URL: redis://redis:6379')
			dependsOn.push('      redis:\n        condition: service_healthy')
		}
		services.push(`  # Production build of the app: docker compose --profile app up --build
  app:
    profiles: [app]
    build: .
    ports:
      - '3000:3000'
    env_file:
      - path: .env
        required: false${env.length ? `\n    environment:\n${env.join('\n')}` : ''}${dependsOn.length ? `\n    depends_on:\n${dependsOn.join('\n')}` : ''}`)
	}
	const header = '# Local services for development: docker compose up -d\n'
	return `${header}services:\n${services.join('\n\n')}\n${volumes.length ? `\nvolumes:\n${volumes.join('\n')}\n` : ''}`
}

function dockerfile(config) {
	const isPnpm = config.packageManager === 'pnpm'
	const version = config.packageManagerVersion ?? 'latest'
	const install = isPnpm ? 'pnpm install --frozen-lockfile' : 'npm ci'
	const build = isPnpm ? 'pnpm build' : 'npm run build'
	return `# Production image. Build: docker build -t ${config.project.name} .
FROM node:26-alpine AS build
WORKDIR /app
ENV SKIP_INSTALL_SIMPLE_GIT_HOOKS=1
${isPnpm ? `RUN npm install -g pnpm@${version}\n` : ''}COPY . .
RUN ${install} && ${build}

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
`
}

const DOCKERIGNORE = `node_modules
.nuxt
.output
.data
.nitro
.cache
dist
.git
.env
.env.*
!.env.example
*.log
`

function ciWorkflow(config, stack) {
	const isPnpm = config.packageManager === 'pnpm'
	const p = pm(config.packageManager)
	const steps = [
		'      - uses: actions/checkout@v5',
		...(isPnpm ? ['      - uses: pnpm/action-setup@v6'] : []),
		`      - uses: actions/setup-node@v5
        with:
          node-version-file: .nvmrc
          cache: ${config.packageManager}`,
		`      - run: ${p.ci}`,
		`      - run: ${p.run('lint')}`,
		`      - run: ${p.run('typecheck')}`,
		...(stack.scripts.test ? [`      - run: ${p.run('test')}`] : []),
		`      - run: ${p.run('build')}`,
	]
	return `# Final check on every push and PR, so agents don't need to run everything locally.
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    env:
      SKIP_INSTALL_SIMPLE_GIT_HOOKS: 1
    steps:
${steps.join('\n')}
`
}

// pnpm (v10.26+/12) only runs dependency install scripts allowed here; others fail the install.
// Review new ones with `pnpm approve-builds` instead of allowing everything.
const RELEASE_AGE_EXCLUDE = `# pnpm ignores versions younger than its minimum release age; the ai:config / ai:update command is exempt
# so it always runs the latest starter release.
minimumReleaseAgeExclude:
  - create-nuxt-ai-starter
`

const PNPM_WORKSPACE = `# Dependencies allowed to run install scripts. Add new ones with: pnpm approve-builds
allowBuilds:
  '@parcel/watcher': true
  '@prisma/engines': true
  '@tailwindcss/oxide': true
  better-sqlite3: true
  esbuild: true
  prisma: true
  sharp: true
  simple-git-hooks: true
  unrs-resolver: true
  vue-demi: true
  # Explicitly skipped (optional speed-ups / not needed on Node):
  msgpackr-extract: false
  workerd: false

${RELEASE_AGE_EXCLUDE}`

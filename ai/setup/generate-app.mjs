// Writes the Nuxt app side: nuxt.config.ts, package.json fields, module files, env, Docker, CI.
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { path, pm, readJson, toJs, write, writeJson } from './utils.mjs'
import { brandIcons } from './brand-icons.mjs'
import { agentTools } from './catalog.mjs'
import { stackSummary } from './resolve.mjs'

const STYLE = { indent: 'tab', quotes: 'single', semi: false }

export function generateApp(config, stack, { force = false } = {}) {
	const p = pm(config.packageManager)
	const written = []
	const track = (file, didWrite = true) => didWrite && written.push(file)

	// The template's own app.vue is replaced on first setup (e.g. to add <UApp>); later runs keep your edits.
	const keepEdited = !force && Boolean(config.setupDone)
	track('app/app.vue', write('app/app.vue', appVue(stack), { once: keepEdited }))
	track('app/pages/index.vue', write('app/pages/index.vue', indexPage(config), { once: keepEdited }))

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

/** The welcome page: project name, chosen AI agents and stack, and a link to the starter. Plain scoped CSS, so it works with any UI choice. */
function indexPage(config) {
	const { modules } = config
	const tiles = {
		claude: { background: '#f4efe6', color: '#d97757' },
		codex: { background: '#000000', color: '#ffffff' },
		cursor: { background: '#141414', color: '#ffffff' },
		copilot: { background: '#ffffff', color: '#000000' },
	}
	const agents = config.agent.tools.filter(key => brandIcons[key] && tiles[key])
	const orm = modules.database === 'sqlite' && modules.orm === 'nuxthub' ? 'drizzle' : modules.orm
	const stack = [
		['nuxt', 'Nuxt'],
		...({ 'nuxt-ui': [['nuxt', 'Nuxt UI']], 'shadcn': [['shadcn', 'shadcn/ui']], 'tailwind': [['tailwind', 'Tailwind CSS']] }[modules.ui] ?? [['vue', 'Vue']]),
		...({ postgresql: [['postgresql', 'PostgreSQL']], sqlite: [['sqlite', 'SQLite']], supabase: [['supabase', 'Supabase']] }[modules.database] ?? []),
		...(['postgresql', 'sqlite'].includes(modules.database) ? [{ nuxthub: ['drizzle', 'Drizzle'], drizzle: ['drizzle', 'Drizzle'], prisma: ['prisma', 'Prisma'] }[orm]].filter(Boolean) : []),
		...(modules.redis ? [['redis', 'Redis']] : []),
		...(modules.auth === 'better-auth' ? [['betterauth', 'Better Auth']] : []),
	]
	const sq = text => `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`
	const agentsConst = agents.length
		? `\nconst agents = [\n${agents.map(key => `\t{ label: ${sq(agentTools[key].label)}, background: ${sq(tiles[key].background)}, color: ${sq(tiles[key].color)}, path: ${sq(brandIcons[key].path)} },`).join('\n')}\n]\n`
		: ''
	const agentList = agents.length
		? `
			<ul
				class="agents"
				aria-label="AI agents"
			>
				<li
					v-for="agent in agents"
					:key="agent.label"
					:title="agent.label"
					:style="{ background: agent.background, color: agent.color }"
				>
					<svg
						viewBox="0 0 24 24"
						width="16"
						height="16"
						aria-hidden="true"
					><path
						fill="currentColor"
						:d="agent.path"
					/></svg>
					<span class="sr-only">{{ agent.label }}</span>
				</li>
			</ul>
`
		: ''
	return `<script setup lang="ts">
const title = ${sq(config.project.name)}
${agentsConst}
const stack = [
${stack.map(([key, label]) => `\t{ label: ${sq(label)}, path: ${sq(brandIcons[key].path)} },`).join('\n')}
]

useSeoMeta({ title })
</script>

<template>
	<main class="welcome">
		<section class="hero">
			<h1>{{ title }}</h1>
			<p class="lead">
				A Nuxt 4 app set up for <strong>AI-assisted development</strong>, with agent rules, skills and formatting ready. Edit <strong>app/pages/index.vue</strong> to make it yours.
			</p>
${agentList}
			<a
				class="button"
				href="https://github.com/razmatinyan/nuxt-ai-starter"
				target="_blank"
				rel="noopener"
			>Star on GitHub</a>
		</section>

		<section
			class="stack"
			aria-labelledby="stack-title"
		>
			<p id="stack-title">
				Set up with
			</p>
			<ul>
				<li
					v-for="item in stack"
					:key="item.label"
				>
					<svg
						viewBox="0 0 24 24"
						width="22"
						height="22"
						aria-hidden="true"
					><path
						fill="currentColor"
						:d="item.path"
					/></svg>
					{{ item.label }}
				</li>
			</ul>
		</section>
	</main>
</template>

<style scoped>
:global(body) {
	margin: 0;
}

.welcome {
	position: relative;
	display: flex;
	box-sizing: border-box;
	min-height: 100vh;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 72px;
	padding: 96px 24px;
	overflow: hidden;
	color-scheme: dark;
	background: #0a0a0a;
	color: #fafafa;
	font-family: Inter, system-ui, sans-serif;
	text-align: center;
	-webkit-font-smoothing: antialiased;
}

.welcome::before {
	position: absolute;
	inset: 0;
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Ccircle cx='1' cy='1' r='1' fill='%23ffffff'/%3E%3C/svg%3E");
	content: '';
	mask-image: linear-gradient(to right, #000 0%, transparent 28%, transparent 72%, #000 100%);
	opacity: 0.12;
	pointer-events: none;
}

.hero,
.stack {
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
}

h1 {
	max-width: 720px;
	margin: 0;
	font-size: clamp(40px, 6vw, 60px);
	font-weight: 600;
	line-height: 1.1;
	letter-spacing: -0.035em;
	overflow-wrap: anywhere;
}

.lead {
	max-width: 460px;
	margin: 20px 0 0;
	color: #a1a1a1;
	font-size: 16px;
	line-height: 1.6;
}

.lead strong {
	color: #fafafa;
	font-weight: 500;
}

.agents {
	display: flex;
	gap: 8px;
	margin: 28px 0 0;
	padding: 0;
	list-style: none;
}

.agents li {
	display: grid;
	width: 30px;
	height: 30px;
	place-items: center;
	border: 1px solid #262626;
	border-radius: 8px;
}

.button {
	margin-top: 32px;
	padding: 10px 20px;
	border-radius: 999px;
	background: #fafafa;
	color: #0a0a0a;
	font-size: 14px;
	font-weight: 500;
	text-decoration: none;
	transition: background-color 0.15s;
}

.button:hover {
	background: #d4d4d4;
}

.button:focus-visible {
	outline: 2px solid #fafafa;
	outline-offset: 3px;
}

.stack p {
	margin: 0 0 24px;
	color: #737373;
	font-size: 14px;
}

.stack ul {
	display: flex;
	flex-wrap: wrap;
	gap: 20px 48px;
	justify-content: center;
	margin: 0;
	padding: 0;
	list-style: none;
}

.stack li {
	display: flex;
	gap: 8px;
	align-items: center;
	color: #a3a3a3;
	font-size: 19px;
	font-weight: 600;
	letter-spacing: -0.02em;
}

.sr-only {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
}
</style>
`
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

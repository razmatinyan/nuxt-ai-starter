// Everything the setup wizard can install, and the presets that pre-select it.
//
// Option fields (all optional except label):
//   label, hint      shown in the wizard
//   modules          entries for nuxt.config `modules`
//   deps, devDeps    packages installed with the chosen package manager
//   css              entries for nuxt.config `css`
//   config           top-level nuxt.config keys (merged); use raw('…') for JS expressions
//   tailwind         true → Tailwind CSS v4 via @tailwindcss/vite
//   files            { path: string | (ctx) => string } written once; existing files are kept (function
//                    variants that now differ are reported, e.g. Lenis needing GSAP sync)
//   env              [{ key, value, comment }] → .env.example (+ .env for local defaults)
//   scripts          package.json scripts
//   skills           extra agent skills to install (folder names in ai/plugin/skills)
//   notes            lines for the "Stack notes" section of AGENTS.md
//   nextSteps        printed after setup (manual steps)
//   provides         extras that become redundant (hidden from the extras list)
//   always           (extras) always installed, never asked (e.g. Nuxt Fonts for the default Inter typeface)

import { readFileSync } from 'node:fs'

export const raw = code => ({ __raw: code })

// Longer file templates live in ./templates as real code (.tpl so editors and linters leave them alone).
const template = name => readFileSync(new URL(`./templates/${name}.tpl`, import.meta.url), 'utf8')

const NUXT_UI_CSS = `@import "tailwindcss";
@import "@nuxt/ui";

@theme {
	--font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
}
`

const TAILWIND_CSS = `@import "tailwindcss";

@theme {
	--font-sans: 'Inter', ui-sans-serif, system-ui, sans-serif;
}
`

export const ui = {
	'nuxt-ui': {
		label: 'Nuxt UI',
		hint: 'official component library (Reka UI + Tailwind). Includes Icon, Fonts and color mode',
		modules: ['@nuxt/ui'],
		deps: ['@nuxt/ui', 'tailwindcss'],
		css: ['~/assets/css/main.css'],
		files: { 'app/assets/css/main.css': NUXT_UI_CSS },
		appWrapper: 'UApp',
		skills: ['nuxt-ui'],
		provides: ['icon', 'fonts', 'color-mode'],
		notes: [
			'UI: Nuxt UI. Use its `U*` components (wrapped in `<UApp>`) before writing custom ones; style with Tailwind utilities and the theme in `app.config.ts`. Look up component props in the Nuxt UI docs, not from memory.',
		],
	},
	'shadcn': {
		label: 'shadcn-vue (shadcn-nuxt)',
		hint: 'copy-in components you own, Tailwind based',
		modules: ['shadcn-nuxt'],
		deps: ['shadcn-nuxt', 'tailwindcss', '@tailwindcss/vite'],
		tailwind: true,
		css: ['~/assets/css/main.css'],
		config: { shadcn: { prefix: '', componentDir: './app/components/ui' } },
		files: { 'app/assets/css/main.css': TAILWIND_CSS },
		notes: [
			'UI: shadcn-vue via `shadcn-nuxt`. Components are copied into `app/components/ui/` with the shadcn-vue CLI and are ours to edit. Add new ones with the CLI instead of writing them by hand.',
		],
		nextSteps: ['Initialise shadcn-vue (interactive): {dlx} shadcn-vue@latest init'],
	},
	'ui-sdk': {
		label: 'UI SDK (beta)',
		hint: 'unstyled, accessible components by Vercel Labs (@ui-sdk/vue)',
		modules: ['@ui-sdk/vue'],
		deps: ['@ui-sdk/vue', '@ui-sdk/core'],
		css: ['@ui-sdk/core/web.css'],
		notes: [
			'UI: UI SDK (`@ui-sdk/vue`, beta). Components are unstyled and auto-imported (`<DialogTrigger>` etc.); keep its accessibility behaviour intact when styling. APIs may change, so check https://ui-sdk.dev/docs/vue before using a component.',
		],
	},
	'tailwind': {
		label: 'Tailwind CSS only',
		hint: 'no component library',
		deps: ['tailwindcss', '@tailwindcss/vite'],
		tailwind: true,
		css: ['~/assets/css/main.css'],
		files: { 'app/assets/css/main.css': TAILWIND_CSS },
		notes: ['UI: Tailwind CSS v4, no component library. Build components in `app/components/`.'],
	},
	'none': {
		label: 'None',
		hint: 'plain CSS',
	},
}

export const auth = {
	'none': { label: 'None' },
	'auth-utils': {
		label: 'nuxt-auth-utils',
		hint: 'sealed-cookie sessions, OAuth, passkeys. No database needed',
		modules: ['nuxt-auth-utils'],
		deps: ['nuxt-auth-utils'],
		env: [{ key: 'NUXT_SESSION_PASSWORD', value: '', comment: 'At least 32 characters. Generated automatically in dev; required in production.' }],
		skills: ['nuxt-auth'],
		notes: ['Auth: `nuxt-auth-utils`. Sessions are sealed cookies (`setUserSession`, `requireUserSession` on the server; `useUserSession()` in the app). Protect server routes on the server, never only in route middleware.'],
	},
	'better-auth': {
		label: 'Better Auth',
		hint: 'accounts stored in your database, email/password, orgs, 2FA (Nuxt module is young)',
		modules: ['@nuxtjs/better-auth'],
		deps: ['@nuxtjs/better-auth', 'better-auth'],
		env: [
			{ key: 'BETTER_AUTH_SECRET', value: '', comment: 'Random secret, at least 32 characters.' },
			{ key: 'BETTER_AUTH_URL', value: 'http://localhost:3000' },
		],
		skills: ['nuxt-auth'],
		requires: 'database',
		notes: ['Auth: Better Auth via `@nuxtjs/better-auth`. Follow the module docs (https://nuxt.com/modules/better-auth) for config; it stores users in our database. Protect server routes on the server, never only in route middleware.'],
		nextSteps: ['Finish Better Auth setup (auth config + database tables): https://nuxt.com/modules/better-auth'],
	},
	'supabase': {
		label: 'Supabase Auth',
		hint: 'hosted auth (pairs with the Supabase database option)',
		modules: ['@nuxtjs/supabase'],
		deps: ['@nuxtjs/supabase'],
		config: { supabase: { redirect: false } },
		env: [
			{ key: 'SUPABASE_URL', value: '' },
			{ key: 'SUPABASE_KEY', value: '', comment: 'Publishable (anon) key.' },
		],
		skills: ['nuxt-auth'],
		notes: ['Auth: Supabase via `@nuxtjs/supabase` (`useSupabaseClient`, `useSupabaseUser`; `serverSupabaseUser` on the server). Redirects are off; protect pages and routes explicitly.'],
	},
}

export const database = {
	none: { label: 'None' },
	postgresql: { label: 'PostgreSQL', hint: 'recommended' },
	sqlite: { label: 'SQLite', hint: 'local file (better-sqlite3)' },
	supabase: {
		label: 'Supabase',
		hint: 'hosted PostgreSQL through the Supabase client',
		modules: ['@nuxtjs/supabase'],
		deps: ['@nuxtjs/supabase'],
		config: { supabase: { redirect: false } },
		env: [
			{ key: 'SUPABASE_URL', value: '' },
			{ key: 'SUPABASE_KEY', value: '', comment: 'Publishable (anon) key.' },
		],
		skills: ['nuxt-database'],
		notes: ['Database: Supabase (PostgreSQL) through `@nuxtjs/supabase`. Change the schema with Supabase migrations, never by hand in production.'],
	},
}

// Only asked for PostgreSQL / SQLite. NuxtHub is PostgreSQL-only here: its SQLite driver (libSQL) loses its
// native binary in self-hosted production bundles, and its migrate CLI doesn't support better-sqlite3.
export const orm = {
	nuxthub: {
		label: 'NuxtHub (Drizzle)',
		hint: 'recommended: database + KV + cache + blob, embedded PGlite in dev, migrations built in',
		postgresOnly: true,
	},
	drizzle: { label: 'Drizzle ORM', hint: 'plain Drizzle, you wire it up' },
	prisma: { label: 'Prisma', hint: 'Prisma ORM, schema in prisma/schema.prisma' },
}

const DRIZZLE_PG_SCHEMA = `import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

// Example table. Edit it, then generate a migration instead of writing SQL by hand.
export const todos = pgTable('todos', {
	id: serial().primaryKey(),
	title: text().notNull(),
	createdAt: timestamp().notNull().defaultNow(),
})
`

const DRIZZLE_SQLITE_SCHEMA = `import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Example table. Edit it, then generate a migration instead of writing SQL by hand.
export const todos = sqliteTable('todos', {
	id: integer().primaryKey({ autoIncrement: true }),
	title: text().notNull(),
	createdAt: integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})
`

const LOCAL_PG_URL = 'postgres://app:app@localhost:5432/app'

// Resolves the data layer from the database + orm + redis answers.
export function dataLayer({ database: db, orm: chosenLayer, redis }) {
	let layer = chosenLayer
	if (db !== 'postgresql' && db !== 'sqlite') {
		return { ...(database[db] ?? {}), ...redisLayer(redis, false) }
	}
	const pg = db === 'postgresql'
	if (!pg && orm[layer]?.postgresOnly) {
		layer = 'drizzle'
	}
	const result = { env: [], notes: [], skills: ['nuxt-database'], deps: [], devDeps: [], files: {}, scripts: {} }

	if (layer === 'nuxthub') {
		result.modules = ['@nuxthub/core']
		result.deps.push('@nuxthub/core', 'drizzle-orm', 'postgres', '@electric-sql/pglite')
		result.devDeps.push('drizzle-kit')
		// Builds (CI, Docker) must not need a database: migrations apply in dev and via `db:migrate` on deploy.
		result.config = { hub: { db: { dialect: 'postgresql', applyMigrationsDuringBuild: false }, ...(redis ? { kv: true, cache: true } : {}) } }
		// `nuxt db generate` (NuxtHub 0.10) reads the schema from the configured buildDir, but `nuxt prepare`
		// writes to .nuxt. Pinning buildDir keeps them in sync. Remove when NuxtHub fixes this.
		result.config.buildDir = '.nuxt'
		result.files['server/db/schema.ts'] = DRIZZLE_PG_SCHEMA
		result.scripts = { 'db:generate': 'nuxt db generate', 'db:migrate': 'nuxt db migrate' }
		result.env.push({ key: 'DATABASE_URL', value: LOCAL_PG_URL, comment: 'Optional in dev: without it NuxtHub uses an embedded PGlite database in .data/.' })
		result.notes.push(
			`Database: PostgreSQL through NuxtHub (\`@nuxthub/core\`, Drizzle ORM). Schema lives in \`server/db/schema.ts\`; query with \`db\` and \`schema\` from \`hub:db\`.`,
			'Migrations: change the schema, then run `db:generate`. Never write or edit files in `server/db/migrations/` by hand. They apply automatically in dev; production runs `db:migrate` on deploy (not during build). Ask before applying migrations to any non-local database.',
		)
	}
	else if (layer === 'drizzle') {
		result.deps.push('drizzle-orm', pg ? 'postgres' : 'better-sqlite3')
		result.devDeps.push('drizzle-kit', ...(pg ? [] : ['@types/better-sqlite3']))
		result.files['server/db/schema.ts'] = pg ? DRIZZLE_PG_SCHEMA : DRIZZLE_SQLITE_SCHEMA
		result.files['drizzle.config.ts'] = drizzleConfig(pg)
		result.files['server/utils/db.ts'] = drizzleClient(pg)
		result.scripts = { 'db:generate': 'drizzle-kit generate', 'db:migrate': 'drizzle-kit migrate', 'db:studio': 'drizzle-kit studio' }
		result.env.push({ key: 'DATABASE_URL', value: pg ? LOCAL_PG_URL : '.data/db.sqlite' })
		result.notes.push(
			`Database: ${pg ? 'PostgreSQL' : 'SQLite'} with Drizzle ORM. Schema in \`server/db/schema.ts\`; client from \`useDb()\` (server/utils/db.ts); import tables from \`server/db/schema\`.`,
			'Migrations: change the schema, then run `db:generate` (drizzle-kit). Never write or edit migration files by hand. Ask before applying migrations to any non-local database.',
		)
	}
	else if (layer === 'prisma') {
		// Prisma ORM 7 (Prisma 8 is a different platform CLI). The client needs a driver adapter.
		result.deps.push('@prisma/client@^7', pg ? '@prisma/adapter-pg@^7' : '@prisma/adapter-better-sqlite3@^7')
		result.devDeps.push('prisma@^7')
		result.files['prisma/schema.prisma'] = prismaSchema(pg)
		result.files['prisma.config.ts'] = PRISMA_CONFIG
		result.files['server/utils/prisma.ts'] = prismaClient(pg)
		result.gitignore = ['# Prisma client (generated on install)', 'server/generated']
		result.eslintIgnores = ['server/generated/**']
		result.scripts = {
			'postinstall': 'prisma generate && nuxt prepare',
			'db:generate': 'prisma migrate dev',
			'db:migrate': 'prisma migrate deploy',
			'db:studio': 'prisma studio',
		}
		result.env.push({ key: 'DATABASE_URL', value: pg ? LOCAL_PG_URL : 'file:./.data/dev.db' })
		result.notes.push(
			`Database: ${pg ? 'PostgreSQL' : 'SQLite'} with Prisma ORM 7. Schema in \`prisma/schema.prisma\`; client from \`usePrisma()\` (server/utils/prisma.ts). The generated client in \`server/generated/\` is rebuilt on install (\`prisma generate\`).`,
			'Migrations: change the schema, then run `db:generate` (prisma migrate dev). Never write or edit migration files by hand. Ask before applying migrations to any non-local database.',
		)
	}

	const r = redisLayer(redis, layer === 'nuxthub')
	return merge(result, r)
}

function redisLayer(redis, viaNuxtHub) {
	if (!redis) {
		return {}
	}
	const result = {
		deps: ['ioredis@^5'],
		env: [{ key: 'REDIS_URL', value: 'redis://localhost:6379' }],
		notes: [],
		files: {},
	}
	if (viaNuxtHub) {
		result.notes.push('Redis: NuxtHub KV and cache use Redis when `REDIS_URL` is set (filesystem in `.data/` otherwise). Use `kv` from `hub:kv` and Nitro `cachedFunction`/`defineCachedEventHandler`.')
	}
	else {
		result.deps.push('unstorage')
		result.files['server/plugins/redis.ts'] = REDIS_PLUGIN
		result.notes.push('Redis: when `REDIS_URL` is set, `server/plugins/redis.ts` mounts it as the `kv` and `cache` storages. Use `useStorage(\'kv\')` and Nitro `cachedFunction`/`defineCachedEventHandler`.')
	}
	return result
}

const REDIS_PLUGIN = `import redisDriver from 'unstorage/drivers/redis'

// Mounts Redis for app data (kv) and Nitro's cache when REDIS_URL is set.
// Without it, Nitro keeps its default in-memory/filesystem storage, so dev works without Redis.
export default defineNitroPlugin(() => {
	const url = process.env.REDIS_URL
	// Prerendering during the build must not depend on Redis.
	if (!url || import.meta.prerender) {
		return
	}
	const storage = useStorage()
	// Without dispose, unmount runs synchronously, so Redis is in place before the first request.
	void storage.unmount('cache', false)
	storage.mount('kv', redisDriver({ url, base: 'kv' }))
	storage.mount('cache', redisDriver({ url, base: 'cache' }))
})
`

function drizzleConfig(pg) {
	const imports = pg
		? `import { defineConfig } from 'drizzle-kit'`
		: `import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { defineConfig } from 'drizzle-kit'`
	const url = pg
		? `const url = process.env.DATABASE_URL ?? ''`
		: `const url = process.env.DATABASE_URL ?? '.data/db.sqlite'
// better-sqlite3 doesn't create missing folders.
mkdirSync(dirname(url), { recursive: true })`
	return `${imports}

// drizzle-kit doesn't read .env by itself.
try {
	process.loadEnvFile()
}
catch {
	// No .env file: rely on the real environment.
}

${url}

export default defineConfig({
	dialect: '${pg ? 'postgresql' : 'sqlite'}',
	schema: './server/db/schema.ts',
	out: './server/db/migrations',
	dbCredentials: { url },
})
`
}

function prismaSchema(pg) {
	return `generator client {
  provider = "prisma-client"
  output   = "../server/generated/prisma"
}

datasource db {
  provider = "${pg ? 'postgresql' : 'sqlite'}"
}

// Example model. Edit it, then run db:generate instead of writing SQL by hand.
model Todo {
  id        Int      @id @default(autoincrement())
  title     String
  createdAt DateTime @default(now())
}
`
}

const PRISMA_CONFIG = `import { defineConfig } from 'prisma/config'

// Prisma CLI doesn't read .env by itself.
try {
	process.loadEnvFile()
}
catch {
	// No .env file: rely on the real environment.
}

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
	},
	datasource: {
		url: process.env.DATABASE_URL ?? '',
	},
})
`

function prismaClient(pg) {
	const adapter = pg
		? { pkg: '@prisma/adapter-pg', name: 'PrismaPg', args: '{ connectionString: url }' }
		: { pkg: '@prisma/adapter-better-sqlite3', name: 'PrismaBetterSqlite3', args: '{ url }' }
	return `import { ${adapter.name} } from '${adapter.pkg}'
import { PrismaClient } from '../generated/prisma/client'

// Lazily created so builds and tests don't need a database connection.
let prisma: PrismaClient | undefined

export function usePrisma() {
	if (!prisma) {
		const url = process.env.DATABASE_URL
		if (!url) {
			throw new Error('DATABASE_URL is not set')
		}
		prisma = new PrismaClient({ adapter: new ${adapter.name}(${adapter.args}) })
	}
	return prisma
}
`
}

function drizzleClient(pg) {
	if (pg) {
		return `import { drizzle } from 'drizzle-orm/postgres-js'

// Lazily created so builds and tests don't need a database connection.
let db: ReturnType<typeof createDb> | undefined

function createDb() {
	const url = process.env.DATABASE_URL
	if (!url) {
		throw new Error('DATABASE_URL is not set')
	}
	return drizzle({ connection: { url } })
}

export function useDb() {
	db ??= createDb()
	return db
}
`
	}
	return `import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { drizzle } from 'drizzle-orm/better-sqlite3'

// Lazily created so builds and tests don't need a database connection.
let db: ReturnType<typeof createDb> | undefined

function createDb() {
	const source = process.env.DATABASE_URL ?? '.data/db.sqlite'
	mkdirSync(dirname(source), { recursive: true })
	return drizzle({ connection: { source } })
}

export function useDb() {
	db ??= createDb()
	return db
}
`
}

const EXAMPLE_TEST = `import { describe, expect, it } from 'vitest'

describe('example', () => {
	it('runs', () => {
		expect(1 + 1).toBe(2)
	})
})
`

const CONTENT_CONFIG = `import { defineCollection, defineContentConfig } from '@nuxt/content'

export default defineContentConfig({
	collections: {
		content: defineCollection({
			type: 'page',
			source: '**/*.md',
		}),
	},
})
`

export const extras = {
	// Essentials
	'test-utils': {
		group: 'essentials',
		label: 'Testing (Vitest + @nuxt/test-utils)',
		modules: ['@nuxt/test-utils/module'],
		devDeps: ['@nuxt/test-utils', 'vitest', '@vue/test-utils', 'happy-dom', 'playwright-core'],
		files: { 'vitest.config.ts': VITEST_CONFIG(), 'test/unit/example.test.ts': EXAMPLE_TEST },
		scripts: { 'test': 'vitest run', 'test:watch': 'vitest' },
		skills: ['nuxt-testing'],
		notes: ['Tests: Vitest projects in `vitest.config.ts`: `test/unit/` (plain Node), `test/nuxt/` (Nuxt runtime, `mountSuspended`), `test/e2e/` (`@nuxt/test-utils/e2e`).'],
	},
	'zod': {
		group: 'essentials',
		label: 'Zod',
		hint: 'validation for API input and forms (Standard Schema)',
		deps: ['zod'],
		notes: ['Validation: Zod. Validate every API body/query with a schema (`readValidatedBody`, `getValidatedQuery`).'],
	},
	'image': { group: 'essentials', label: 'Nuxt Image', modules: ['@nuxt/image'], deps: ['@nuxt/image'], notes: ['Images: use `<NuxtImg>`/`<NuxtPicture>` instead of `<img>` for local and remote images.'] },
	'icon': { group: 'essentials', label: 'Nuxt Icon', hint: 'Iconify icons', modules: ['@nuxt/icon'], deps: ['@nuxt/icon'] },
	'fonts': { group: 'essentials', label: 'Nuxt Fonts', always: true, modules: ['@nuxt/fonts'], deps: ['@nuxt/fonts'] },
	'color-mode': { group: 'essentials', label: 'Color mode', hint: 'dark/light', modules: ['@nuxtjs/color-mode'], deps: ['@nuxtjs/color-mode'] },
	'vueuse': { group: 'essentials', label: 'VueUse', hint: 'auto-imported composables', modules: ['@vueuse/nuxt'], deps: ['@vueuse/nuxt', '@vueuse/core'], notes: ['Composables: VueUse is auto-imported; prefer it over hand-written browser/event utilities.'] },
	'hints': { group: 'essentials', label: 'Nuxt Hints', hint: 'dev-time performance/security hints', modules: ['@nuxt/hints'], deps: ['@nuxt/hints'] },

	// SEO & content
	'seo': {
		group: 'content',
		label: 'Nuxt SEO',
		hint: 'sitemap, robots, OG images, schema.org',
		modules: ['@nuxtjs/seo'],
		deps: ['@nuxtjs/seo'],
		site: true,
		removes: ['public/robots.txt'],
		notes: ['SEO: Nuxt SEO (`@nuxtjs/seo`). Set page meta with `useSeoMeta`/`defineOgImage`; robots.txt and the sitemap are generated, so don\'t add them to `public/`.'],
	},
	'content': {
		group: 'content',
		label: 'Nuxt Content',
		hint: 'Markdown/YAML content with a query API',
		modules: ['@nuxt/content'],
		deps: ['@nuxt/content'],
		// Node's built-in SQLite: no native better-sqlite3 build needed.
		config: { content: { experimental: { sqliteConnector: 'native' } } },
		files: { 'content.config.ts': CONTENT_CONFIG, 'content/index.md': '# Hello\n\nThis page lives in `content/index.md`.\n' },
		notes: ['Content: Nuxt Content v3. Collections are defined in `content.config.ts`; query with `queryCollection()`.'],
	},
	'i18n': {
		group: 'content',
		label: 'i18n',
		modules: ['@nuxtjs/i18n'],
		deps: ['@nuxtjs/i18n'],
		config: { i18n: { defaultLocale: 'en', locales: [{ code: 'en', name: 'English', file: 'en.json' }] } },
		files: { 'i18n/locales/en.json': '{\n\t"welcome": "Welcome"\n}\n' },
		notes: ['i18n: `@nuxtjs/i18n`. No hard-coded user-facing strings; add keys to every file in `i18n/locales/`.'],
	},

	// Security & quality
	'security': { group: 'quality', label: 'Nuxt Security', hint: 'OWASP headers, CSP, rate limiting', modules: ['nuxt-security'], deps: ['nuxt-security'], notes: ['Security: `nuxt-security` sets CSP and security headers. Loosen them per route in `routeRules`, never globally, and only when asked.'] },
	'a11y': { group: 'quality', label: 'Nuxt A11y (alpha)', hint: 'axe-core checks in DevTools, dev only', modules: ['@nuxt/a11y'], devDeps: ['@nuxt/a11y'] },
	'sentry': {
		group: 'quality',
		label: 'Sentry',
		hint: 'error monitoring (set up with the Sentry wizard after install)',
		nextSteps: ['Set up Sentry (interactive, needs a Sentry account): {dlx} @sentry/wizard@latest -i nuxt'],
		notes: ['Monitoring: Sentry (`@sentry/nuxt`). Don\'t log secrets or personal data in errors.'],
	},

	// Scripts & analytics
	'scripts': { group: 'scripts', label: 'Nuxt Scripts', hint: 'analytics, ads, embeds without hurting performance', modules: ['@nuxt/scripts'], deps: ['@nuxt/scripts'], notes: ['Third-party scripts: load them with `@nuxt/scripts` (`useScript*` / registry), never with raw `<script>` tags.'] },

	// AI features
	'ai-sdk': {
		group: 'ai',
		label: 'AI SDK',
		hint: 'Vercel AI SDK for chat/streaming (ai + @ai-sdk/vue + Anthropic provider)',
		deps: ['ai', '@ai-sdk/vue', '@ai-sdk/anthropic'],
		env: [{ key: 'ANTHROPIC_API_KEY', value: '', comment: 'Server-only. Never expose it to the client.' }],
		skills: ['ai-sdk'],
		notes: ['AI features: Vercel AI SDK (`ai`, `@ai-sdk/vue`, `@ai-sdk/anthropic`). Call models only from server routes; stream to the client with the `@ai-sdk/vue` helpers.'],
	},
	'ai-ready': { group: 'ai', label: 'nuxt-ai-ready', hint: 'gives YOUR app llms.txt, Markdown pages and an MCP server', modules: ['nuxt-ai-ready'], deps: ['nuxt-ai-ready'], site: true },

	// Animation & scroll
	'gsap': {
		group: 'motion',
		label: 'GSAP',
		hint: 'animations + popular plugins (ScrollTrigger, SplitText, Flip, Draggable, …), useGsap() cleans up',
		deps: ['gsap'],
		files: {
			'app/lib/gsap.ts': template('motion/gsap.ts'),
			'app/plugins/gsap.client.ts': template('motion/gsap.client.ts'),
			'app/composables/useGsap.ts': template('motion/useGsap.ts'),
		},
		skills: ['motion'],
		notes: ['Animation: GSAP. The popular plugins (ScrollTrigger, ScrollToPlugin, SplitText, Flip, Observer, Draggable, MotionPathPlugin, CustomEase, DrawSVGPlugin, MorphSVGPlugin) are listed in `app/lib/gsap.ts`, registered once and passed to `useGsap()`; add or remove plugins only there. Animate only through `useGsap()`, which scopes everything to the component and reverts it on unmount; never call `gsap.*` at the top level of `<script setup>`.'],
	},
	'lenis': {
		group: 'motion',
		label: 'Lenis',
		hint: 'smooth scrolling with useLenis(); synced with GSAP ScrollTrigger when both are chosen',
		deps: ['lenis'],
		css: ['lenis/dist/lenis.css'],
		files: {
			// With GSAP, its ticker drives Lenis and Lenis updates ScrollTrigger.
			'app/plugins/lenis.client.ts': ({ stack }) => template(stack.extras.includes('gsap') ? 'motion/lenis-gsap.client.ts' : 'motion/lenis.client.ts'),
			'app/composables/useLenis.ts': template('motion/useLenis.ts'),
		},
		skills: ['motion'],
		notes: ['Smooth scroll: Lenis, one app-wide instance from `app/plugins/lenis.client.ts`. Use `useLenis()` (`lenis?.scrollTo(...)`) instead of `window.scrollTo`; it is `undefined` on the server and when the user prefers reduced motion. Put `data-lenis-prevent` on nested scroll areas (modals, menus).'],
	},

	// State
	'pinia': { group: 'state', label: 'Pinia', hint: 'only if useState is not enough', modules: ['@pinia/nuxt'], deps: ['@pinia/nuxt', 'pinia'], notes: ['State: Pinia stores in `app/stores/`. Use `useState` for simple shared state.'] },
}

export const extraGroups = {
	essentials: 'Essentials',
	content: 'SEO & content',
	quality: 'Security & quality',
	scripts: 'Scripts & analytics',
	ai: 'AI features',
	motion: 'Animation & scroll',
	state: 'State',
}

export const presets = {
	minimal: {
		label: 'Minimal',
		hint: 'Tailwind, tests, Zod. Add the rest later',
		modules: { ui: 'tailwind', auth: 'none', database: 'none', orm: 'nuxthub', redis: false, extras: ['test-utils', 'zod', 'icon'] },
		docker: { services: false, production: false },
	},
	saas: {
		label: 'SaaS app',
		hint: 'Nuxt UI, auth, PostgreSQL + Redis via NuxtHub, Docker',
		modules: { ui: 'nuxt-ui', auth: 'auth-utils', database: 'postgresql', orm: 'nuxthub', redis: true, extras: ['test-utils', 'zod', 'image', 'vueuse', 'hints', 'security'] },
		docker: { services: true, production: true },
	},
	content: {
		label: 'Content / marketing site',
		hint: 'Nuxt UI, Content, SEO, Image, Scripts, a11y',
		modules: { ui: 'nuxt-ui', auth: 'none', database: 'none', orm: 'nuxthub', redis: false, extras: ['test-utils', 'image', 'content', 'seo', 'scripts', 'a11y', 'hints'] },
		docker: { services: false, production: true },
	},
	custom: {
		label: 'Custom',
		hint: 'choose everything yourself',
		modules: { ui: 'nuxt-ui', auth: 'none', database: 'none', orm: 'nuxthub', redis: false, extras: ['test-utils', 'zod', 'image', 'vueuse'] },
		docker: { services: false, production: false },
	},
}

export const agentDefaults = {
	comments: 'minimal',
	coAuthor: false,
	verify: 'on-request',
	targetedTests: true,
	decisionDocs: true,
	tools: ['claude', 'codex', 'cursor', 'copilot'],
	playwrightMcp: false,
}

export const commentPolicies = {
	minimal: { label: 'Minimal', hint: 'only explain why, where it isn\'t obvious' },
	none: { label: 'None', hint: 'no comments, also none in the generated files' },
	jsdoc: { label: 'JSDoc + why', hint: 'JSDoc on exports, why-comments inside' },
}

export const agentTools = {
	claude: { label: 'Claude Code' },
	codex: { label: 'Codex' },
	cursor: { label: 'Cursor' },
	copilot: { label: 'GitHub Copilot (VS Code)' },
}

// Editor settings that make saving run ESLint's fix-all (see generate-editors.mjs).
export const editors = {
	vscode: { label: 'VS Code / Cursor / Windsurf', hint: '.vscode/settings.json + recommended extensions' },
	zed: { label: 'Zed', hint: '.zed/settings.json' },
	jetbrains: { label: 'WebStorm / JetBrains', hint: 'no files; uses .editorconfig, one setting to switch on' },
}

// Off = agents ask first. The defaults match agentDefaults.
export const agentBehaviour = {
	'verify-after-feature': { label: 'Run typecheck and build after each finished feature', hint: 'never after small edits; off = ask first' },
	'targeted-tests': { label: 'Run the tests for the code they changed, once' },
}

export const agentExtras = {
	'co-author': { label: 'AI co-author line on commits and PRs' },
	'decision-docs': { label: 'Record architecture decisions in docs/decisions/' },
	'playwright-mcp': { label: 'Playwright MCP', hint: 'agents can open the app in a browser' },
}

// Database and toolkit in one pick. NuxtHub is PostgreSQL-only (see `orm`).
export const databaseChoices = {
	'none': { label: 'None' },
	'postgresql:nuxthub': { label: 'PostgreSQL · NuxtHub', hint: 'recommended: Drizzle, migrations, embedded PGlite in dev' },
	'postgresql:drizzle': { label: 'PostgreSQL · Drizzle' },
	'postgresql:prisma': { label: 'PostgreSQL · Prisma' },
	'sqlite:drizzle': { label: 'SQLite · Drizzle' },
	'sqlite:prisma': { label: 'SQLite · Prisma' },
	'supabase': { label: 'Supabase', hint: 'hosted PostgreSQL through the Supabase client' },
}

function merge(a, b) {
	const out = { ...a }
	for (const [key, value] of Object.entries(b)) {
		if (Array.isArray(value)) {
			out[key] = [...(out[key] ?? []), ...value]
		}
		else if (value && typeof value === 'object') {
			out[key] = { ...(out[key] ?? {}), ...value }
		}
		else {
			out[key] = value
		}
	}
	return out
}

function VITEST_CONFIG() {
	return `import { defineConfig } from 'vitest/config'
import { defineVitestProject } from '@nuxt/test-utils/config'

export default defineConfig({
	test: {
		passWithNoTests: true,
		projects: [
			{
				test: {
					name: 'unit',
					include: ['test/unit/**/*.{test,spec}.ts'],
					environment: 'node',
				},
			},
			{
				test: {
					name: 'e2e',
					include: ['test/e2e/**/*.{test,spec}.ts'],
					environment: 'node',
				},
			},
			await defineVitestProject({
				test: {
					name: 'nuxt',
					include: ['test/nuxt/**/*.{test,spec}.ts'],
					environment: 'nuxt',
				},
			}),
		],
	},
})
`
}

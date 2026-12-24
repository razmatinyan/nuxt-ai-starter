import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// SOURCE is the template (where this wizard lives); TARGET is the project being set up.
// They are the same folder when the wizard runs inside a downloaded copy of the template.
export const SOURCE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
let TARGET = SOURCE

export function setTarget(dir) {
	TARGET = resolve(dir)
}

export function getTarget() {
	return TARGET
}

export const isInPlace = () => TARGET === SOURCE

/** Path inside the project being set up. */
export function path(...parts) {
	return resolve(TARGET, ...parts)
}

/** Path inside the template. */
export function sourcePath(...parts) {
	return resolve(SOURCE, ...parts)
}

// Files that exist only to build and test the template itself, never in a project.
export const TEMPLATE_ONLY = [
	'ai',
	'create',
	'.claude-plugin',
	'.github/workflows/starter.yml',
	'.github/workflows/release-create.yml',
	'.github/workflows/demo.yml',
	'LICENSE',
	'PRIVACY.md',
	'README.md',
	'ai.config.json',
	'node_modules',
	'.git',
	'.nuxt',
	'.output',
	'.data',
	'llms.txt',
	'llms-full.txt',
]

let stripping = false

/** With the "no comments" policy, generated files are written without comments too. */
export function setStripComments(value) {
	stripping = value
}

/** Writes a file (LF, final newline). `once` skips files that already exist. Returns true if written. */
export function write(file, content, { once = false, keepComments = false } = {}) {
	const target = path(file)
	if (once && existsSync(target)) {
		return false
	}
	mkdirSync(dirname(target), { recursive: true })
	const text = stripping && !keepComments ? stripComments(content, file) : content
	writeFileSync(target, text.replace(/\r\n/g, '\n').replace(/\n*$/, '\n'))
	return true
}

export function writeJson(file, data, options) {
	return write(file, JSON.stringify(data, null, '\t'), options)
}

export function readJson(file, fallback) {
	const target = path(file)
	return existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : fallback
}

const TEXT_FILE = /\.(?:[cm]?[jt]s|vue|json|jsonc|md|ya?ml|toml|css|html|txt|prisma)$|(?:^|[\\/])(?:\.[\w.-]+|Dockerfile)$/

/** Copies the template's app skeleton into the project (everything except template-only files). */
export function copySkeleton() {
	const copied = []
	const walk = (dir) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const from = join(dir, entry.name)
			const rel = relative(SOURCE, from).replaceAll('\\', '/')
			if (TEMPLATE_ONLY.includes(rel)) {
				continue
			}
			if (entry.isDirectory()) {
				walk(from)
			}
			else if (TEXT_FILE.test(rel)) {
				write(rel, readFileSync(from, 'utf8'))
				copied.push(rel)
			}
			else {
				mkdirSync(dirname(path(rel)), { recursive: true })
				copyFileSync(from, path(rel))
				copied.push(rel)
			}
		}
	}
	walk(SOURCE)
	return copied
}

/** After an in-place setup, removes the template's own tooling from the project. */
export function removeTemplateOnly() {
	const removed = []
	for (const rel of ['ai', 'create', '.claude-plugin', '.github/workflows/starter.yml', '.github/workflows/release-create.yml', '.github/workflows/demo.yml', 'LICENSE', 'PRIVACY.md']) {
		if (existsSync(path(rel))) {
			rmSync(path(rel), { recursive: true, force: true })
			removed.push(`${rel} (removed)`)
		}
	}
	return removed
}

/** Deletes generated files for tools or editors that were deselected, and their folder once it is empty. */
export function removePaths(paths) {
	for (const target of paths) {
		rmSync(path(target), { recursive: true, force: true })
		const parent = dirname(path(target))
		if (parent !== path('.') && existsSync(parent) && readdirSync(parent).length === 0) {
			rmSync(parent, { recursive: true, force: true })
		}
	}
}

const HASH_COMMENTS = /(?:^|[\\/])(?:\.editorconfig|\.gitattributes|\.gitignore|\.dockerignore|Dockerfile|\.env(?:\.[\w-]+)?)$|\.(?:ya?ml|toml)$/
const SLASH_COMMENTS = /\.(?:[cm]?[jt]s|vue|jsonc?|prisma)$/
const DIRECTIVE = /^\s*\/\/(?:\/\s*<reference|\s*@ts-|\s*eslint-)/

/** Removes whole-line comments (and comment blocks) from generated code and config files. */
export function stripComments(text, file) {
	const lines = text.replace(/\r\n/g, '\n').split('\n')
	let kept = lines
	if (HASH_COMMENTS.test(file)) {
		kept = lines.filter(line => !/^\s*#/.test(line))
	}
	else if (SLASH_COMMENTS.test(file)) {
		kept = []
		let inBlock = false
		for (const line of lines) {
			if (inBlock) {
				inBlock = !line.includes('*/')
				continue
			}
			if (/^\s*\/\*/.test(line)) {
				inBlock = !line.includes('*/')
				continue
			}
			if (/^\s*\/\//.test(line) && !DIRECTIVE.test(line)) {
				continue
			}
			if (/^\s*<!--.*-->\s*$/.test(line)) {
				continue
			}
			kept.push(line)
		}
	}
	return kept.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '')
}

/** Package-manager specific commands. */
export function pm(name) {
	const isPnpm = name === 'pnpm'
	return {
		name,
		run: script => (isPnpm ? `pnpm ${script}` : `npm run ${script}`),
		exec: bin => (isPnpm ? `pnpm exec ${bin}` : `npx ${bin}`),
		dlx: isPnpm ? 'pnpm dlx' : 'npx',
		install: isPnpm ? 'pnpm install' : 'npm install',
		add: isPnpm ? 'pnpm add' : 'npm install',
		addDev: isPnpm ? 'pnpm add -D' : 'npm install -D',
		ci: isPnpm ? 'pnpm install --frozen-lockfile' : 'npm ci',
		lockfile: isPnpm ? 'pnpm-lock.yaml' : 'package-lock.json',
		create: isPnpm ? 'pnpm --config.dlx-cache-max-age=0 dlx create-nuxt-ai-starter@latest' : 'npx create-nuxt-ai-starter@latest',
	}
}

/** Serialises a value as a JS object literal (single quotes, tabs). raw('expr') values are emitted verbatim. */
export function toJs(value, depth = 0) {
	const pad = '\t'.repeat(depth + 1)
	const end = '\t'.repeat(depth)
	if (value && typeof value === 'object' && '__raw' in value) {
		return value.__raw
	}
	if (Array.isArray(value)) {
		if (value.length === 0) {
			return '[]'
		}
		if (value.every(item => typeof item !== 'object')) {
			return `[${value.map(item => toJs(item)).join(', ')}]`
		}
		return `[\n${value.map(item => `${pad}${toJs(item, depth + 1)},`).join('\n')}\n${end}]`
	}
	if (value && typeof value === 'object') {
		const entries = Object.entries(value)
		if (entries.length === 0) {
			return '{}'
		}
		const key = k => (/^[a-z_$][\w$]*$/i.test(k) ? k : `'${k}'`)
		return `{\n${entries.map(([k, v]) => `${pad}${key(k)}: ${toJs(v, depth + 1)},`).join('\n')}\n${end}}`
	}
	if (typeof value === 'string') {
		return `'${value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`
	}
	return String(value)
}

export function deepMerge(target, source) {
	for (const [key, value] of Object.entries(source ?? {})) {
		if (value && typeof value === 'object' && !Array.isArray(value) && !('__raw' in value)) {
			target[key] = deepMerge(target[key] && typeof target[key] === 'object' ? target[key] : {}, value)
		}
		else {
			target[key] = value
		}
	}
	return target
}

export const unique = items => [...new Set(items)]

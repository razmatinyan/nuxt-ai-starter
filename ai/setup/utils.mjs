import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const CONFIG_FILE = resolve(ROOT, 'ai.config.json')

export function path(...parts) {
	return resolve(ROOT, ...parts)
}

/** Writes a file (LF, final newline). `once` skips files that already exist. Returns true if written. */
export function write(file, content, { once = false } = {}) {
	const target = path(file)
	if (once && existsSync(target)) {
		return false
	}
	mkdirSync(dirname(target), { recursive: true })
	const normalized = content.replace(/\r\n/g, '\n').replace(/\n*$/, '\n')
	writeFileSync(target, normalized)
	return true
}

export function writeJson(file, data, options) {
	return write(file, JSON.stringify(data, null, '\t'), options)
}

export function readJson(file, fallback) {
	const target = path(file)
	return existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : fallback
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

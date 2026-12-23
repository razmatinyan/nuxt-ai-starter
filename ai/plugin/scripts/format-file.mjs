#!/usr/bin/env node
// Formats files right after an AI agent edits them, using the project's own ESLint config.
// Agents write files directly, so editor format-on-save never runs for them; this hook closes that gap.
//
// Used by:
//   - Claude Code: PostToolUse hook (payload has tool_input.file_path)
//   - Codex:       PostToolUse hook (apply_patch payload has the patch text in tool_input.command)
// The pre-commit hook (lint-staged) is the final safety net for tools without hooks.
//
// Always exits 0: formatting must never block an agent's edit.

import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { isAbsolute, relative, resolve } from 'node:path'

const LINTABLE = /\.(?:[cm]?[jt]s|vue|css|scss|html)$/i
const SKIP_DIRS = /(?:^|[\\/])(?:node_modules|\.nuxt|\.output|\.data|\.nitro|dist)(?:[\\/]|$)/

function readPayload() {
	try {
		const raw = readFileSync(0, 'utf8')
		return raw.trim() ? JSON.parse(raw) : {}
	}
	catch {
		return {}
	}
}

function findRoot(payload) {
	const candidates = [process.env.CLAUDE_PROJECT_DIR, payload.cwd, process.cwd()].filter(Boolean)
	for (const start of candidates) {
		let dir = resolve(start)
		while (true) {
			if (existsSync(resolve(dir, 'package.json')) && existsSync(resolve(dir, 'node_modules', 'eslint'))) {
				return dir
			}
			const parent = resolve(dir, '..')
			if (parent === dir) {
				break
			}
			dir = parent
		}
	}
	return null
}

function pathsFromPatch(text) {
	const paths = []
	for (const line of String(text).split(/\r?\n/)) {
		const match = line.match(/^\*\*\* (?:Add File|Update File|Move to): (.+)$/)
		if (match) {
			paths.push(match[1].trim())
		}
	}
	return paths
}

function collectPaths(payload) {
	const input = payload.tool_input ?? {}
	const paths = []
	for (const key of ['file_path', 'path', 'filePath']) {
		if (typeof input[key] === 'string') {
			paths.push(input[key])
		}
	}
	for (const key of ['command', 'patch', 'input']) {
		if (typeof input[key] === 'string' && input[key].includes('*** ')) {
			paths.push(...pathsFromPatch(input[key]))
		}
	}
	return paths
}

const payload = readPayload()
const root = findRoot(payload)
if (!root || !existsSync(resolve(root, '.nuxt', 'eslint.config.mjs'))) {
	// Dependencies not installed or `nuxt prepare` not run yet: nothing to format with.
	process.exit(0)
}

const base = payload.cwd ? resolve(payload.cwd) : root
const files = [...new Set(collectPaths(payload))]
	.map(file => (isAbsolute(file) ? file : resolve(base, file)))
	.filter(file => LINTABLE.test(file) && existsSync(file))
	.map(file => relative(root, file))
	.filter(file => !file.startsWith('..') && !SKIP_DIRS.test(file))

if (files.length === 0) {
	process.exit(0)
}

spawnSync(
	process.execPath,
	[resolve(root, 'node_modules', 'eslint', 'bin', 'eslint.js'), '--fix', '--no-warn-ignored', ...files],
	{ cwd: root, stdio: 'ignore', timeout: 55_000 },
)

process.exit(0)

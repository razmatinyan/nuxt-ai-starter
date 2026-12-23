// Dependency-free terminal prompts, so the wizard runs before `install` (it picks the package manager).
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { styleText } from 'node:util'

let rl
let lines

// Reads answers through a buffered line iterator, so piped input (scripts, CI) works as well as a TTY.
// At end of input every remaining question takes its default.
async function ask(prompt) {
	rl ??= createInterface({ input: stdin, output: stdout, terminal: Boolean(stdin.isTTY) })
	lines ??= rl[Symbol.asyncIterator]()
	stdout.write(prompt)
	const { value, done } = await lines.next()
	if (!stdin.isTTY) {
		stdout.write(`${done ? '' : value}\n`)
	}
	return done ? '' : value
}

export function closePrompts() {
	rl?.close()
	rl = undefined
	lines = undefined
}

export const color = {
	title: text => styleText(['bold', 'cyan'], text),
	dim: text => styleText('dim', text),
	ok: text => styleText('green', text),
	warn: text => styleText('yellow', text),
	err: text => styleText('red', text),
	bold: text => styleText('bold', text),
}

export function heading(text) {
	stdout.write(`\n${color.title(`◆ ${text}`)}\n`)
}

function list(entries, isSelected) {
	entries.forEach(([, option], index) => {
		const marker = isSelected(index) ? color.ok('●') : color.dim('○')
		const hint = option.hint ? color.dim(` — ${option.hint}`) : ''
		stdout.write(`  ${marker} ${String(index + 1).padStart(2)}. ${option.label}${hint}\n`)
	})
}

/** Pick one key from { key: { label, hint } }. */
export async function select(question, options, defaultKey) {
	const entries = Object.entries(options)
	const defaultIndex = Math.max(0, entries.findIndex(([key]) => key === defaultKey))
	heading(question)
	list(entries, index => index === defaultIndex)
	while (true) {
		const answer = (await ask(color.dim(`  Number [${defaultIndex + 1}]: `))).trim()
		if (!answer) {
			return entries[defaultIndex][0]
		}
		const index = Number(answer) - 1
		if (entries[index]) {
			return entries[index][0]
		}
		stdout.write(color.warn(`  Enter a number between 1 and ${entries.length}.\n`))
	}
}

/** Pick several keys. Enter keeps the defaults, "0" or "none" clears them. */
export async function multiselect(question, options, defaultKeys = []) {
	const entries = Object.entries(options)
	const defaults = entries.map(([key], index) => (defaultKeys.includes(key) ? index : -1)).filter(index => index >= 0)
	heading(question)
	list(entries, index => defaults.includes(index))
	const shown = defaults.length ? defaults.map(index => index + 1).join(',') : 'none'
	while (true) {
		const answer = (await ask(color.dim(`  Numbers, comma separated [${shown}] (0 = none): `))).trim().toLowerCase()
		if (!answer) {
			return defaults.map(index => entries[index][0])
		}
		if (answer === '0' || answer === 'none') {
			return []
		}
		const indexes = answer.split(/[\s,]+/).filter(Boolean).map(part => Number(part) - 1)
		if (indexes.every(index => entries[index])) {
			return [...new Set(indexes)].map(index => entries[index][0])
		}
		stdout.write(color.warn(`  Use numbers between 1 and ${entries.length}, e.g. 1,3,4.\n`))
	}
}

export async function confirm(question, defaultValue = true) {
	const suffix = defaultValue ? 'Y/n' : 'y/N'
	while (true) {
		const answer = (await ask(`${color.title('◆')} ${question} ${color.dim(`(${suffix})`)} `)).trim().toLowerCase()
		if (!answer) {
			return defaultValue
		}
		if (['y', 'yes'].includes(answer)) {
			return true
		}
		if (['n', 'no'].includes(answer)) {
			return false
		}
	}
}

export async function text(question, defaultValue = '') {
	const answer = (await ask(`${color.title('◆')} ${question} ${color.dim(`[${defaultValue}]`)} `)).trim()
	return answer || defaultValue
}

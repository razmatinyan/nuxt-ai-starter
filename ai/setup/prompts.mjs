// Dependency-free terminal prompts (the wizard runs before anything is installed).
// In a terminal: arrow keys to move, space to toggle, enter to confirm.
// With piped input (CI, scripts): one answer per line, empty line = default.
import { emitKeypressEvents } from 'node:readline'
import { createInterface } from 'node:readline/promises'
import { styleText } from 'node:util'

let input = process.stdin
let output = process.stdout

/** For tests: use other streams. `stream.isTTY` decides between the interactive and the line-based prompts. */
export function usePromptStreams(inputStream, outputStream) {
	input = inputStream
	output = outputStream
}

export const color = {
	title: text => styleText(['bold', 'cyan'], text),
	dim: text => styleText('dim', text),
	ok: text => styleText('green', text),
	warn: text => styleText('yellow', text),
	err: text => styleText('red', text),
	bold: text => styleText('bold', text),
	accent: text => styleText('cyan', text),
}

const write = text => output.write(text)
const isInteractive = () => Boolean(input.isTTY && typeof input.setRawMode === 'function')

export function heading(text) {
	write(`\n${color.title(`◆ ${text}`)}\n`)
}

export function step(index, total, title, hint = '') {
	write(`\n${color.title(`Step ${index}/${total} · ${title}`)}${hint ? color.dim(`  ${hint}`) : ''}\n`)
}

/* ------------------------------------------------------------------ interactive engine */

const ESC = '\x1B['
// eslint-disable-next-line no-control-regex
const ANSI = /\x1B\[[0-9;]*m/g
const visible = text => text.replace(ANSI, '').length

function fit(text) {
	const width = Math.max(20, (output.columns || 80) - 1)
	if (visible(text) <= width) {
		return text
	}
	// Drop colouring and cut: truncated lines are hints, so plain text is fine.
	return `${text.replace(ANSI, '').slice(0, width - 1)}…`
}

/** Renders `frame()` and re-renders on every key until `onKey` returns { done, value }. */
function interactive(frame, onKey) {
	return new Promise((resolve, reject) => {
		let drawn = 0
		const draw = () => {
			const lines = frame().map(fit)
			write(`${drawn ? `${ESC}${drawn}A` : ''}\r${ESC}0J${lines.join('\n')}\n`)
			drawn = lines.length
		}
		const cleanup = () => {
			input.off('keypress', handler)
			input.setRawMode(false)
			input.pause()
			write(`${ESC}?25h`)
		}
		const handler = (str, key = {}) => {
			if (key.ctrl && key.name === 'c') {
				cleanup()
				write('\n')
				reject(Object.assign(new Error('Cancelled'), { cancelled: true }))
				return
			}
			const result = onKey(key, str)
			if (result?.done) {
				write(`${ESC}${drawn}A\r${ESC}0J${result.summary}\n`)
				cleanup()
				resolve(result.value)
				return
			}
			draw()
		}
		emitKeypressEvents(input)
		input.setRawMode(true)
		input.resume()
		input.on('keypress', handler)
		write(`${ESC}?25l`)
		draw()
	})
}

const summaryLine = (question, answer) => `${color.ok('◇')} ${question} ${color.dim('·')} ${answer}`

/* ------------------------------------------------------------------ select */

/** Pick one key from { key: { label, hint } }. */
export async function select(question, options, defaultKey) {
	const entries = Object.entries(options)
	let cursor = Math.max(0, entries.findIndex(([key]) => key === defaultKey))
	if (!isInteractive()) {
		return lineSelect(question, entries, cursor)
	}
	return interactive(
		() => [
			`${color.accent('◆')} ${color.bold(question)}`,
			...entries.map(([, option], index) => {
				const active = index === cursor
				const hint = option.hint ? color.dim(` — ${option.hint}`) : ''
				return `  ${active ? color.accent('❯ ●') : color.dim('  ○')} ${active ? color.bold(option.label) : option.label}${hint}`
			}),
			color.dim('  ↑↓ move · enter select'),
		],
		(key) => {
			if (key.name === 'up' || key.name === 'k') {
				cursor = (cursor - 1 + entries.length) % entries.length
			}
			else if (key.name === 'down' || key.name === 'j') {
				cursor = (cursor + 1) % entries.length
			}
			else if (key.name === 'return' || key.name === 'enter') {
				return { done: true, value: entries[cursor][0], summary: summaryLine(question, entries[cursor][1].label) }
			}
		},
	)
}

/* ------------------------------------------------------------------ multiselect */

/**
 * Pick several keys. `groups` is either { key: option } or [{ title, options: { key: option } }].
 * Space toggles, `a` toggles the whole group under the cursor, enter confirms.
 */
export async function multiselect(question, groups, defaultKeys = []) {
	const sections = Array.isArray(groups) ? groups : [{ title: '', options: groups }]
	const rows = []
	for (const section of sections) {
		const entries = Object.entries(section.options)
		if (entries.length === 0) {
			continue
		}
		if (section.title) {
			rows.push({ type: 'header', title: section.title })
		}
		for (const [key, option] of entries) {
			rows.push({ type: 'option', key, option, section: section.title })
		}
	}
	const selected = new Set(defaultKeys.filter(key => rows.some(row => row.key === key)))
	if (!isInteractive()) {
		return lineMultiselect(question, rows, selected)
	}

	const optionRows = rows.map((row, index) => (row.type === 'option' ? index : -1)).filter(index => index >= 0)
	let cursor = 0
	let offset = 0
	const labelOf = key => rows.find(row => row.key === key)?.option.label

	return interactive(
		() => {
			const height = Math.max(6, (output.rows || 30) - 5)
			const current = optionRows[cursor]
			// Keep the cursor (and its group header) inside the visible window.
			if (current < offset) {
				offset = rows[current - 1]?.type === 'header' ? current - 1 : current
			}
			else if (current >= offset + height) {
				offset = current - height + 1
			}
			if (cursor === 0) {
				offset = 0
			}
			const window = rows.slice(offset, offset + height).map((row, index) => {
				if (row.type === 'header') {
					return `  ${color.title(row.title)}`
				}
				const active = offset + index === current
				const box = selected.has(row.key) ? color.ok('◼') : color.dim('◻')
				const hint = row.option.hint ? color.dim(` — ${row.option.hint}`) : ''
				return `  ${active ? color.accent('❯') : ' '} ${box} ${active ? color.bold(row.option.label) : row.option.label}${hint}`
			})
			const more = rows.length > height
				? color.dim(`  ${offset > 0 ? '↑ more above · ' : ''}${offset + height < rows.length ? '↓ more below · ' : ''}${selected.size} selected`)
				: color.dim(`  ${selected.size} selected`)
			return [
				`${color.accent('◆')} ${color.bold(question)}`,
				...window,
				more,
				color.dim('  ↑↓ move · space toggle · a toggle group · enter confirm'),
			]
		},
		(key, str) => {
			const row = rows[optionRows[cursor]]
			if (key.name === 'up' || key.name === 'k') {
				cursor = (cursor - 1 + optionRows.length) % optionRows.length
			}
			else if (key.name === 'down' || key.name === 'j') {
				cursor = (cursor + 1) % optionRows.length
			}
			else if (key.name === 'space' || str === ' ') {
				selected.has(row.key) ? selected.delete(row.key) : selected.add(row.key)
			}
			else if (key.name === 'a') {
				const group = rows.filter(other => other.type === 'option' && other.section === row.section)
				const allOn = group.every(other => selected.has(other.key))
				group.forEach(other => (allOn ? selected.delete(other.key) : selected.add(other.key)))
			}
			else if (key.name === 'return' || key.name === 'enter') {
				const value = rows.filter(other => other.type === 'option' && selected.has(other.key)).map(other => other.key)
				const answer = value.length ? value.map(labelOf).join(', ') : 'none'
				return { done: true, value, summary: summaryLine(question, answer) }
			}
		},
	)
}

/* ------------------------------------------------------------------ text */

export async function text(question, defaultValue = '') {
	if (!isInteractive()) {
		const answer = (await ask(`${color.title('◆')} ${question} ${color.dim(`[${defaultValue}]`)} `)).trim()
		return answer || defaultValue
	}
	let value = ''
	return interactive(
		() => [`${color.accent('◆')} ${color.bold(question)} ${value || color.dim(defaultValue)}${color.accent('▏')}`],
		(key, str) => {
			if (key.name === 'return' || key.name === 'enter') {
				const answer = value.trim() || defaultValue
				return { done: true, value: answer, summary: summaryLine(question, answer) }
			}
			if (key.name === 'backspace') {
				value = value.slice(0, -1)
			}
			else if (str && !key.ctrl && !key.meta && str.length === 1 && str >= ' ') {
				value += str
			}
		},
	)
}

/* ------------------------------------------------------------------ line-based fallback */

let rl
let lines

// Buffered line iterator, so piped input works; at end of input every question takes its default.
async function ask(prompt) {
	rl ??= createInterface({ input, output, terminal: false })
	lines ??= rl[Symbol.asyncIterator]()
	write(prompt)
	const { value, done } = await lines.next()
	write(`${done ? '' : value}\n`)
	return done ? '' : value
}

async function lineSelect(question, entries, defaultIndex) {
	heading(question)
	entries.forEach(([, option], index) => {
		const hint = option.hint ? color.dim(` — ${option.hint}`) : ''
		write(`  ${index === defaultIndex ? color.ok('●') : color.dim('○')} ${String(index + 1).padStart(2)}. ${option.label}${hint}\n`)
	})
	while (true) {
		const answer = (await ask(color.dim(`  Number [${defaultIndex + 1}]: `))).trim()
		if (!answer) {
			return entries[defaultIndex][0]
		}
		if (entries[Number(answer) - 1]) {
			return entries[Number(answer) - 1][0]
		}
		write(color.warn(`  Enter a number between 1 and ${entries.length}.\n`))
	}
}

async function lineMultiselect(question, rows, selected) {
	heading(question)
	const options = rows.filter(row => row.type === 'option')
	for (const row of rows) {
		if (row.type === 'header') {
			write(`  ${color.title(row.title)}\n`)
			continue
		}
		const number = options.indexOf(row) + 1
		const hint = row.option.hint ? color.dim(` — ${row.option.hint}`) : ''
		write(`  ${selected.has(row.key) ? color.ok('●') : color.dim('○')} ${String(number).padStart(2)}. ${row.option.label}${hint}\n`)
	}
	const shown = options.map((row, index) => (selected.has(row.key) ? index + 1 : 0)).filter(Boolean).join(',') || 'none'
	while (true) {
		const answer = (await ask(color.dim(`  Numbers, comma separated [${shown}] (0 = none): `))).trim().toLowerCase()
		if (!answer) {
			return options.filter(row => selected.has(row.key)).map(row => row.key)
		}
		if (answer === '0' || answer === 'none') {
			return []
		}
		const picked = answer.split(/[\s,]+/).filter(Boolean).map(part => options[Number(part) - 1])
		if (picked.every(Boolean)) {
			return [...new Set(picked.map(row => row.key))]
		}
		write(color.warn(`  Use numbers between 1 and ${options.length}, e.g. 1,3,4.\n`))
	}
}

export function closePrompts() {
	rl?.close()
	rl = undefined
	lines = undefined
}

// Writes editor settings so saving a file runs the same ESLint fix as the agent hooks and the pre-commit hook.
// Re-run by `ai:config` together with the agent files.
import { spawnSync } from 'node:child_process'
import { editors } from './catalog.mjs'
import { removePaths, write, writeJson } from './utils.mjs'

export function generateEditors(config) {
	const chosen = new Set(config.editors ?? [])
	const written = []

	if (chosen.has('vscode')) {
		written.push(write('.vscode/settings.json', VSCODE_SETTINGS) && '.vscode/settings.json')
		written.push(writeJson('.vscode/extensions.json', VSCODE_EXTENSIONS) && '.vscode/extensions.json')
	}
	else {
		// .vscode/mcp.json belongs to Copilot and is handled with the agent files.
		removePaths(['.vscode/settings.json', '.vscode/extensions.json'])
	}

	if (chosen.has('zed')) {
		written.push(write('.zed/settings.json', ZED_SETTINGS) && '.zed/settings.json')
	}
	else {
		removePaths(['.zed/settings.json'])
	}

	return written.filter(Boolean)
}

/**
 * Pre-selects editors: the one whose built-in terminal runs the wizard, otherwise the ones installed
 * (found by their command line launcher), otherwise VS Code.
 */
export function detectEditors(env = process.env) {
	if (env.ZED_TERM || env.TERM_PROGRAM === 'zed') {
		return ['zed']
	}
	// Cursor and Windsurf report themselves as vscode too, and read .vscode/settings.json.
	if (env.TERM_PROGRAM === 'vscode') {
		return ['vscode']
	}
	if (env.TERMINAL_EMULATOR?.includes('JetBrains')) {
		return ['jetbrains']
	}
	const installed = new Set()
	for (const [editor, launchers] of Object.entries(LAUNCHERS)) {
		if (launchers.some(onPath)) {
			installed.add(editor)
		}
	}
	return installed.size ? Object.keys(editors).filter(key => installed.has(key)) : ['vscode']
}

export function parseEditors(value) {
	const list = value.split(',').map(item => item.trim()).filter(Boolean)
	const unknown = list.filter(item => !(item in editors))
	if (unknown.length) {
		throw new Error(`--editors: unknown editor "${unknown.join('", "')}". Use: ${Object.keys(editors).join(', ')}`)
	}
	return list
}

const LAUNCHERS = {
	vscode: ['code', 'cursor', 'windsurf'],
	zed: ['zed'],
	jetbrains: ['webstorm', 'idea'],
}

function onPath(command) {
	const finder = process.platform === 'win32' ? 'where' : 'which'
	return spawnSync(finder, [command], { stdio: 'ignore' }).status === 0
}

const VSCODE_SETTINGS = `{
	// One formatter for everyone: ESLint, configured in nuxt.config.ts (eslint.config.stylistic).
	// AI agents run the same ESLint through a hook after each edit, so saved files match byte for byte.
	// The editor's own formatters (and Prettier) are switched off on purpose.
	"editor.formatOnSave": false,
	"editor.codeActionsOnSave": {
		"source.fixAll.eslint": "explicit",
		"source.organizeImports": "never"
	},
	"editor.defaultFormatter": "dbaeumer.vscode-eslint",
	"eslint.format.enable": true,
	"eslint.useFlatConfig": true,
	"eslint.validate": ["javascript", "typescript", "vue", "css", "scss", "html"],
	"prettier.enable": false,

	"editor.insertSpaces": false,
	"editor.tabSize": 3,
	"editor.detectIndentation": false,
	"files.eol": "\\n",
	"files.insertFinalNewline": true,
	"files.trimTrailingWhitespace": true,

	"[markdown]": {
		"files.trimTrailingWhitespace": false
	},
	"[yaml]": {
		"editor.insertSpaces": true,
		"editor.tabSize": 2
	}
}
`

const VSCODE_EXTENSIONS = {
	recommendations: ['dbaeumer.vscode-eslint', 'Vue.volar', 'EditorConfig.EditorConfig'],
	unwantedRecommendations: ['esbenp.prettier-vscode'],
}

const ZED_SETTINGS = `{
	// One formatter for everyone: ESLint, configured in nuxt.config.ts (eslint.config.stylistic).
	// AI agents run the same ESLint through a hook after each edit, so saved files match byte for byte.
	// Saving runs only ESLint's fix-all; Zed's own formatters and Prettier are switched off on purpose.
	"hard_tabs": true,
	"tab_size": 3,
	"ensure_final_newline_on_save": true,
	"remove_trailing_whitespace_on_save": true,
	"prettier": {
		"allowed": false
	},
	"languages": {
		"JavaScript": {
			"format_on_save": "on",
			"formatter": [],
			"code_actions_on_format": {
				"source.fixAll.eslint": true
			}
		},
		"TypeScript": {
			"format_on_save": "on",
			"formatter": [],
			"code_actions_on_format": {
				"source.fixAll.eslint": true
			}
		},
		"Vue.js": {
			"language_servers": ["eslint", "..."],
			"format_on_save": "on",
			"formatter": [],
			"code_actions_on_format": {
				"source.fixAll.eslint": true
			}
		},
		"YAML": {
			"hard_tabs": false,
			"tab_size": 2
		},
		"Markdown": {
			"remove_trailing_whitespace_on_save": false
		}
	}
}
`

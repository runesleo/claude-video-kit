#!/usr/bin/env node
/**
 * kit — thin project scaffolding CLI for claude-video-kit.
 *
 * Local-only: creates starter files. Never uploads, publishes, or spends money.
 */

import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const INIT_TEMPLATE_FILES = [
  'brief.md',
  'script.json',
  'motion-storyboard.json',
  'review-input.json',
  'README.md',
]

export function defaultProjectTitle(projectDir) {
  const name = basename(resolve(projectDir))
  const cleaned = name.replace(/[-_]+/g, ' ').trim()
  if (!cleaned || cleaned === '.' || cleaned === '..') return 'New video project'
  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
}

function optionValue(args, name) {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

function applyTitle(content, title) {
  return content.split('__TITLE__').join(title)
}

export async function initProject(outputDir, options = {}) {
  const target = resolve(outputDir)
  try {
    await access(target)
    throw new Error(`init output already exists: ${target}`)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }

  const source = resolve(options.templateDir || resolve(KIT_ROOT, 'templates/video-project'))
  const title = options.title || defaultProjectTitle(target)
  await mkdir(target, { recursive: true })

  for (const name of INIT_TEMPLATE_FILES) {
    const raw = await readFile(resolve(source, name), 'utf8')
    await writeFile(resolve(target, name), applyTitle(raw, title))
  }

  return { target, title, files: [...INIT_TEMPLATE_FILES] }
}

function printHelp() {
  console.log([
    'Usage: kit <command> [options]',
    'Commands: init',
    '  init <dir> [--title <name>]  Scaffold a new local video project',
    '  --help, -h                   Show this help without side effects',
    '',
    'Examples:',
    '  kit init my-video',
    '  kit init ./projects/latency --title "Latency budget"',
    '  npm run init -- my-video',
  ].join('\n'))
}

export async function cli(args) {
  const [command, projectArg] = args
  if (args.includes('--help') || args.includes('-h') || command === 'help' || !command) {
    printHelp()
    return
  }

  if (command === 'init') {
    if (!projectArg) throw new Error('usage: kit init <dir> [--title <name>]')
    if (args.includes('--title') && !optionValue(args, '--title')) {
      throw new Error('usage: kit init <dir> [--title <name>]')
    }
    const title = optionValue(args, '--title')
    const result = await initProject(projectArg, { title })
    console.log(`kit init: ${result.target}`)
    console.log(`title: ${result.title}`)
    console.log(`files: ${result.files.join(', ')}`)
    console.log('next: edit brief/storyboard/script, then run independent review before render')
    return
  }

  throw new Error('usage: kit <init> ...')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  cli(process.argv.slice(2)).catch((error) => {
    console.error(error?.message || error)
    process.exitCode = 1
  })
}

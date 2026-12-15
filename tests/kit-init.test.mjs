import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { access, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  INIT_TEMPLATE_FILES,
  defaultProjectTitle,
  initProject,
} from '../scripts/kit.mjs'

function runNode(args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { ...options, shell: false })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('close', (code) => resolve({ code, stdout, stderr }))
  })
}

function runPython(args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn('python3', args, { ...options, shell: false })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('close', (code) => resolve({ code, stdout, stderr }))
  })
}

test('defaultProjectTitle humanizes directory names', () => {
  assert.equal(defaultProjectTitle('/tmp/latency-budget'), 'Latency Budget')
  assert.equal(defaultProjectTitle('my_video'), 'My Video')
})

test('initProject scaffolds the starter files, applies title, and refuses overwrite', async () => {
  const root = await mkdtemp(join(tmpdir(), 'kit-init-'))
  const template = join(root, 'template')
  const output = join(root, 'fresh-project')
  await mkdir(template)
  for (const name of INIT_TEMPLATE_FILES) {
    await writeFile(join(template, name), `template:${name}:__TITLE__\n`)
  }

  const result = await initProject(output, { templateDir: template, title: 'Latency Budget' })
  assert.equal(result.target, output)
  assert.equal(result.title, 'Latency Budget')
  assert.deepEqual(result.files, INIT_TEMPLATE_FILES)

  for (const name of INIT_TEMPLATE_FILES) {
    assert.equal(await readFile(join(output, name), 'utf8'), `template:${name}:Latency Budget\n`)
  }

  await assert.rejects(
    () => initProject(output, { templateDir: template, title: 'Latency Budget' }),
    /already exists/i,
  )
})

test('kit init CLI is help-safe and scaffolds a storyboard that passes the production gate', async () => {
  const kit = join(process.cwd(), 'scripts/kit.mjs')
  const root = await mkdtemp(join(tmpdir(), 'kit-init-cli-'))
  const before = await runNode([kit, 'init', '--help'], { cwd: root })
  assert.equal(before.code, 0, before.stderr)
  assert.match(before.stdout, /Usage: kit/)
  assert.match(before.stdout, /init <dir>/)
  assert.deepEqual(await readdir(root), [])

  const project = join(root, 'demo-shorts')
  const created = await runNode([kit, 'init', project, '--title', 'Demo Shorts'])
  assert.equal(created.code, 0, created.stderr)
  assert.match(created.stdout, /kit init:/)
  assert.match(created.stdout, /Demo Shorts/)

  for (const name of INIT_TEMPLATE_FILES) await access(join(project, name))

  const script = JSON.parse(await readFile(join(project, 'script.json'), 'utf8'))
  assert.equal(script.title, 'Demo Shorts')
  assert.equal(script.preset, 'shorts')
  assert.ok(Array.isArray(script.slides) && script.slides.length >= 3)

  const storyboard = JSON.parse(await readFile(join(project, 'motion-storyboard.json'), 'utf8'))
  assert.equal(storyboard.schema, 'motion-storyboard/v1')
  assert.equal(storyboard.title, 'Demo Shorts')

  const review = JSON.parse(await readFile(join(project, 'review-input.json'), 'utf8'))
  assert.equal(review.reviewer, 'REPLACE_WITH_INDEPENDENT_REVIEWER')
  assert.equal(review.checks.facts.status, 'fix')

  const gate = await runPython(['scripts/check_storyboard.py', project], { cwd: process.cwd() })
  assert.equal(gate.code, 0, gate.stderr)
  assert.match(gate.stdout, /MOTION STORYBOARD PASS/)

  const conflict = await runNode([kit, 'init', project])
  assert.notEqual(conflict.code, 0)
  assert.match(conflict.stderr, /already exists/i)
})

test('kit init npm script and package bin stay wired', async () => {
  const rootPackage = JSON.parse(await readFile(join(process.cwd(), 'package.json'), 'utf8'))
  assert.equal(rootPackage.bin.kit, './scripts/kit.mjs')
  assert.equal(typeof rootPackage.scripts.init, 'string')
  assert.match(rootPackage.scripts.init, /kit\.mjs init/)

  const help = await runNode([join(process.cwd(), 'scripts/kit.mjs'), 'help'])
  assert.equal(help.code, 0, help.stderr)
  assert.match(help.stdout, /Usage: kit/)
})

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'

const root = process.cwd()

test('DiffSlide composition exports DiffSide and uses branded layout', async () => {
  const source = await readFile(
    join(root, 'remotion/src/compositions/DiffSlide.tsx'),
    'utf8',
  )
  assert.match(source, /export type DiffSide/)
  assert.match(source, /export const DiffSlide/)
  assert.match(source, /BrandedSlideLayout/)
  assert.match(source, /#ef4444/)
  assert.match(source, /#4fae50/)
  assert.doesNotMatch(source, /CaptionsLayer/)
})

test('Root registers diff in SlideMeta union and render branch', async () => {
  const source = await readFile(join(root, 'remotion/src/Root.tsx'), 'utf8')
  assert.match(source, /from "\.\/compositions\/DiffSlide"/)
  assert.match(source, /\|\s*"diff"/)
  assert.match(source, /before\?: DiffSide/)
  assert.match(source, /after\?: DiffSide/)
  assert.match(source, /slide\.type === "diff"/)
  assert.match(source, /<DiffSlide[\s\S]*before=\{slide\.before\}/)
  assert.match(source, /after=\{slide\.after\}/)
})

test('diff-demo example script includes a typed diff slide', async () => {
  const raw = await readFile(join(root, 'examples/diff-demo/script.json'), 'utf8')
  const script = JSON.parse(raw)
  const diffs = script.slides.filter((s) => s.type === 'diff')
  assert.ok(diffs.length >= 1, 'expected at least one diff slide')
  for (const slide of diffs) {
    assert.equal(typeof slide.title, 'string')
    assert.ok(slide.before, 'diff slide requires before')
    assert.ok(slide.after, 'diff slide requires after')
    const hasBeforeContent =
      (Array.isArray(slide.before.items) && slide.before.items.length > 0) ||
      typeof slide.before.body === 'string'
    const hasAfterContent =
      (Array.isArray(slide.after.items) && slide.after.items.length > 0) ||
      typeof slide.after.body === 'string'
    assert.ok(hasBeforeContent, 'before needs items or body')
    assert.ok(hasAfterContent, 'after needs items or body')
  }
})

test('README roadmap marks Diff slide complete', async () => {
  const en = await readFile(join(root, 'README.md'), 'utf8')
  const zh = await readFile(join(root, 'README.zh.md'), 'utf8')
  assert.match(en, /\[x\] Diff slide \(before\/after comparison, Schoger-style\)/)
  assert.match(zh, /\[x\] 对比 slide（before\/after 那种 Schoger 风）/)
  assert.doesNotMatch(
    en,
    /\[ \] Diff slide \(before\/after comparison, Schoger-style\)/,
  )
})

test('check_gate classifies diff outside chart and text buckets', async () => {
  const source = await readFile(join(root, 'scripts/check_gate.py'), 'utf8')
  assert.match(source, /DIFF_TYPES = \{"diff"\}/)
  assert.doesNotMatch(source, /CHART_TYPES = \{[^}]*"diff"/)
  assert.doesNotMatch(source, /TEXT_TYPES = \{[^}]*"diff"/)
})

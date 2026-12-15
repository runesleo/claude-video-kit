import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const geometryUrl = pathToFileURL(
  join(root, 'remotion/src/compositions/charts/chartGeometry.ts'),
).href

const {
  layoutBars,
  linePoints,
  polylinePath,
  polylineLength,
  maxChartValue,
  chartToneColor,
  DEFAULT_CHART_PLOT,
} = await import(geometryUrl)

test('maxChartValue never returns below 1', () => {
  assert.equal(maxChartValue([]), 1)
  assert.equal(maxChartValue([{ label: 'a', value: 0 }]), 1)
  assert.equal(maxChartValue([{ label: 'a', value: 12 }, { label: 'b', value: 4 }]), 12)
})

test('layoutBars places bars inside the plot and scales heights', () => {
  const items = [
    { label: 'A', value: 50 },
    { label: 'B', value: 100 },
  ]
  const bars = layoutBars(items, DEFAULT_CHART_PLOT)
  assert.equal(bars.length, 2)
  assert.ok(bars[1].fullHeight > bars[0].fullHeight)
  assert.ok(bars[0].x >= DEFAULT_CHART_PLOT.padLeft)
  assert.ok(
    bars[1].x + bars[1].width <=
      DEFAULT_CHART_PLOT.width - DEFAULT_CHART_PLOT.padRight + 0.01,
  )
})

test('line path helpers produce a drawable polyline', () => {
  const items = [
    { label: 'Q1', value: 10 },
    { label: 'Q2', value: 20 },
    { label: 'Q3', value: 15 },
  ]
  const points = linePoints(items)
  assert.equal(points.length, 3)
  const d = polylinePath(points)
  assert.match(d, /^M /)
  assert.match(d, / L /)
  assert.ok(polylineLength(points) > 0)
})

test('chartToneColor is exhaustive for known tones', () => {
  const palette = {
    accent: '#a',
    invalid: '#i',
    verified: '#v',
    neutral: '#n',
  }
  assert.equal(chartToneColor('accent', palette), '#a')
  assert.equal(chartToneColor('invalid', palette), '#i')
  assert.equal(chartToneColor('verified', palette), '#v')
  assert.equal(chartToneColor('neutral', palette), '#n')
  assert.equal(chartToneColor(undefined, palette), '#n')
})

test('check_gate counts type=chart as a chart slide', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'chart-gate-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(join(dir, 'PREPRODUCTION-GATE.md'), [
    '| # | 画面 | type |',
    '|---|------|------|',
    '| 1 | 动画图表 | `chart` |',
    '',
  ].join('\n'))
  await writeFile(join(dir, 'script.json'), JSON.stringify({
    slides: [
      {
        type: 'chart',
        title: 'Retention',
        chart: {
          kind: 'bar',
          items: [
            { label: 'W1', value: 40 },
            { label: 'W2', value: 55, tone: 'accent' },
          ],
        },
      },
    ],
  }))

  const gate = join(root, 'scripts/check_gate.py')
  const result = spawnSync('python3', [gate, dir], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  assert.match(result.stdout, /图表 1/)
  assert.match(result.stdout, /✅ chart/)
})

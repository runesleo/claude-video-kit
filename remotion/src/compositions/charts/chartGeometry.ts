/**
 * Pure SVG geometry helpers for the generic `chart` slide.
 * Kept free of Remotion/React so Node tests can assert path math without a renderer.
 */

export type ChartKind = "bar" | "line";

export type ChartDatum = {
  label: string;
  value: number;
  tone?: "accent" | "invalid" | "verified" | "neutral";
  note?: string;
};

export type ChartPlotBox = {
  width: number;
  height: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
};

export const DEFAULT_CHART_PLOT: ChartPlotBox = {
  width: 1600,
  height: 720,
  padLeft: 72,
  padRight: 48,
  padTop: 36,
  padBottom: 96,
};

export const chartToneColor = (
  tone: ChartDatum["tone"] | undefined,
  palette: {
    accent: string;
    invalid: string;
    verified: string;
    neutral: string;
  },
): string => {
  switch (tone) {
    case "accent":
      return palette.accent;
    case "invalid":
      return palette.invalid;
    case "verified":
      return palette.verified;
    case "neutral":
    case undefined:
      return palette.neutral;
    default: {
      const _exhaustive: never = tone;
      return _exhaustive;
    }
  }
};

export const maxChartValue = (items: ChartDatum[]): number =>
  Math.max(...items.map((item) => item.value), 1);

export type BarLayout = {
  x: number;
  y: number;
  width: number;
  fullHeight: number;
  labelX: number;
  labelY: number;
};

/** Vertical bar slots inside an SVG plot box. */
export const layoutBars = (
  items: ChartDatum[],
  plot: ChartPlotBox = DEFAULT_CHART_PLOT,
): BarLayout[] => {
  const { width, height, padLeft, padRight, padTop, padBottom } = plot;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const max = maxChartValue(items);
  const n = Math.max(items.length, 1);
  const gap = Math.min(36, innerW / (n * 4));
  const barW = (innerW - gap * (n - 1)) / n;

  return items.map((item, i) => {
    const fullHeight = (item.value / max) * innerH;
    const x = padLeft + i * (barW + gap);
    const y = padTop + (innerH - fullHeight);
    return {
      x,
      y,
      width: barW,
      fullHeight,
      labelX: x + barW / 2,
      labelY: height - padBottom + 36,
    };
  });
};

/** Polyline points for a line chart (percent-complete grows the visible path). */
export const linePoints = (
  items: ChartDatum[],
  plot: ChartPlotBox = DEFAULT_CHART_PLOT,
): Array<{ x: number; y: number }> => {
  const { width, height, padLeft, padRight, padTop, padBottom } = plot;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const max = maxChartValue(items);
  const n = Math.max(items.length, 1);

  return items.map((item, i) => {
    const x = n === 1 ? padLeft + innerW / 2 : padLeft + (i / (n - 1)) * innerW;
    const y = padTop + (1 - item.value / max) * innerH;
    return { x, y };
  });
};

export const polylinePath = (points: Array<{ x: number; y: number }>): string => {
  if (points.length === 0) return "";
  return points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");
};

/** Approximate polyline length for stroke-dasharray reveal animation. */
export const polylineLength = (points: Array<{ x: number; y: number }>): number => {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    len += Math.hypot(dx, dy);
  }
  return len;
};

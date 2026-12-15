/**
 * ChartSlide — generic data chart rendered as animated SVG.
 *
 * Use when the deck needs a drop-in chart composition that draws real SVG
 * geometry (bars grow, line path reveals) rather than CSS/div stand-ins.
 *
 * script.json:
 *   {
 *     "type": "chart",
 *     "title": "Weekly retention",
 *     "subtitle": "Active users returning within 7 days",
 *     "chart": {
 *       "kind": "bar",
 *       "unit": "%",
 *       "decimals": 0,
 *       "items": [
 *         {"label": "W1", "value": 42},
 *         {"label": "W2", "value": 51, "tone": "accent"},
 *         {"label": "W3", "value": 47},
 *         {"label": "W4", "value": 58, "tone": "verified"}
 *       ]
 *     },
 *     "footnote": "Sample cohort · n=1,204"
 *   }
 *
 * `kind: "line"` uses the same `items` as ordered points and reveals an SVG path.
 */
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { ChartFrame, DS, useCountUp, useGrow } from "./chartBase";
import {
  ChartDatum,
  ChartKind,
  chartToneColor,
  DEFAULT_CHART_PLOT,
  layoutBars,
  linePoints,
  polylineLength,
  polylinePath,
} from "./chartGeometry";

export type ChartItem = ChartDatum;

const NEUTRAL = "#3a4454";

const palette = {
  accent: DS.accent,
  invalid: DS.invalid,
  verified: DS.verified,
  neutral: NEUTRAL,
};

const SvgBar: React.FC<{
  item: ChartItem;
  layout: ReturnType<typeof layoutBars>[number];
  delay: number;
  unit: string;
  decimals: number;
}> = ({ item, layout, delay, unit, decimals }) => {
  const grow = useGrow(delay);
  const counted = useCountUp(item.value, delay);
  const height = interpolate(grow, [0, 1], [0, layout.fullHeight]);
  const y = layout.y + (layout.fullHeight - height);
  const color = chartToneColor(item.tone, palette);

  return (
    <g>
      <rect
        x={layout.x}
        y={y}
        width={layout.width}
        height={height}
        rx={10}
        ry={10}
        fill={color}
        opacity={0.92}
      />
      <text
        x={layout.x + layout.width / 2}
        y={y - 16}
        textAnchor="middle"
        fill={item.tone && item.tone !== "neutral" ? color : DS.muted}
        fontSize={28}
        fontWeight={800}
        fontFamily={DS.mono}
        opacity={grow}
      >
        {counted.toFixed(decimals)}
        {unit ? ` ${unit}` : ""}
      </text>
      <text
        x={layout.labelX}
        y={layout.labelY}
        textAnchor="middle"
        fill={DS.muted}
        fontSize={26}
        fontFamily={DS.sans}
        opacity={grow}
      >
        {item.label}
      </text>
    </g>
  );
};

/** Line markers must not call hooks inside `.map` of the parent — wrap each point. */
const LinePoint: React.FC<{
  item: ChartItem;
  point: { x: number; y: number };
  delay: number;
  color: string;
  unit: string;
  decimals: number;
}> = ({ item, point, delay, color, unit, decimals }) => {
  const pointGrow = useGrow(delay);
  const counted = useCountUp(item.value, delay);
  return (
    <g opacity={pointGrow}>
      <circle cx={point.x} cy={point.y} r={10} fill={color} />
      <text
        x={point.x}
        y={point.y - 22}
        textAnchor="middle"
        fill={DS.text}
        fontSize={26}
        fontWeight={700}
        fontFamily={DS.mono}
      >
        {counted.toFixed(decimals)}
        {unit ? ` ${unit}` : ""}
      </text>
      <text
        x={point.x}
        y={DEFAULT_CHART_PLOT.height - DEFAULT_CHART_PLOT.padBottom + 36}
        textAnchor="middle"
        fill={DS.muted}
        fontSize={26}
        fontFamily={DS.sans}
      >
        {item.label}
      </text>
    </g>
  );
};

const SvgLineChart: React.FC<{
  items: ChartItem[];
  unit: string;
  decimals: number;
}> = ({ items, unit, decimals }) => {
  const grow = useGrow(8);
  const points = linePoints(items, DEFAULT_CHART_PLOT);
  const d = polylinePath(points);
  const totalLen = Math.max(polylineLength(points), 1);
  const dashOffset = interpolate(grow, [0, 1], [totalLen, 0]);
  const color = chartToneColor(
    items.find((item) => item.tone && item.tone !== "neutral")?.tone ?? "accent",
    palette,
  );

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={totalLen}
        strokeDashoffset={dashOffset}
      />
      {points.map((point, i) => (
        <LinePoint
          key={`${items[i].label}-${i}`}
          item={items[i]}
          point={point}
          delay={10 + i * 5}
          color={color}
          unit={unit}
          decimals={decimals}
        />
      ))}
    </g>
  );
};

export const ChartSlide: React.FC<{
  title: string;
  subtitle?: string;
  footnote?: string;
  slideNumber?: number;
  totalSlides?: number;
  bare?: boolean;
  kind?: ChartKind;
  items: ChartItem[];
  unit?: string;
  decimals?: number;
}> = ({
  title,
  subtitle,
  footnote,
  slideNumber,
  totalSlides,
  bare,
  kind = "bar",
  items,
  unit = "",
  decimals = 1,
}) => {
  const plot = DEFAULT_CHART_PLOT;
  const bars = layoutBars(items, plot);

  return (
    <AbsoluteFill>
      <ChartFrame
        title={title}
        subtitle={subtitle}
        footnote={footnote}
        slideNumber={slideNumber}
        totalSlides={totalSlides}
        bare={bare}
      >
        <svg
          viewBox={`0 0 ${plot.width} ${plot.height}`}
          width="100%"
          height="100%"
          role="img"
          aria-label={title}
          style={{ overflow: "visible" }}
        >
          {/* baseline */}
          <line
            x1={plot.padLeft}
            y1={plot.height - plot.padBottom}
            x2={plot.width - plot.padRight}
            y2={plot.height - plot.padBottom}
            stroke={DS.panel}
            strokeWidth={3}
          />
          {kind === "line" ? (
            <SvgLineChart items={items} unit={unit} decimals={decimals} />
          ) : (
            bars.map((layout, i) => (
              <SvgBar
                key={`${items[i].label}-${i}`}
                item={items[i]}
                layout={layout}
                delay={8 + i * 6}
                unit={unit}
                decimals={decimals}
              />
            ))
          )}
        </svg>
      </ChartFrame>
    </AbsoluteFill>
  );
};

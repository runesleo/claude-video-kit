import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BrandedSlideLayout, BrandConfig } from "./BrandedSlideLayout";

/** One side of a before/after comparison panel. */
export type DiffSide = {
  /** Panel eyebrow label. Defaults to "Before" / "After". */
  label?: string;
  /** Optional short caption under the label (e.g. "实色边框"). */
  eyebrow?: string;
  /** Bullet / line items shown in the panel. Prefer short UI tips. */
  items?: string[];
  /** Paragraph alternative when items are omitted. */
  body?: string;
};

export type DiffSlideProps = {
  slideNumber: number;
  totalSlides: number;
  durationInFrames?: number;
  brand?: BrandConfig;
  title: string;
  before: DiffSide;
  after: DiffSide;
  /** Multiplier for font sizes (driven by preset). */
  fontScale?: number;
};

const BEFORE_COLOR = "#ef4444";
const AFTER_COLOR = "#4fae50";
const PANEL_BG = "#16161e";
const FONT =
  '"PingFang SC", "SF Pro Display", "Helvetica Neue", sans-serif';

/**
 * Diff slide — Schoger-style before/after comparison.
 *
 * Two branded panels sit side by side: the left (before) uses the warning red
 * accent; the right (after) uses the verified green. Title fades in, then each
 * panel springs up, then items stagger inside the panels.
 *
 * script.json:
 *   {
 *     "type": "diff",
 *     "title": "按钮边框别用实色",
 *     "before": {
 *       "label": "Before",
 *       "eyebrow": "实色边框",
 *       "items": ["border: 1px solid #000", "阴影糊成一团"]
 *     },
 *     "after": {
 *       "label": "After",
 *       "eyebrow": "透明 ring",
 *       "items": ["ring + 10% opacity", "干净清晰"]
 *     }
 *   }
 */
export const DiffSlide: React.FC<DiffSlideProps> = ({
  slideNumber,
  totalSlides,
  durationInFrames,
  brand,
  title,
  before,
  after,
  fontScale = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [8, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const beforeSpring = spring({
    frame: frame - 18,
    fps,
    config: { damping: 16 },
  });
  const afterSpring = spring({
    frame: frame - 28,
    fps,
    config: { damping: 16 },
  });

  return (
    <BrandedSlideLayout
      slideNumber={slideNumber}
      totalSlides={totalSlides}
      durationInFrames={durationInFrames}
      brand={brand}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          fontFamily: FONT,
        }}
      >
        <div
          style={{
            fontSize: 52 * fontScale,
            fontWeight: 700,
            color: "#f9fafb",
            opacity: titleOpacity,
            marginBottom: 40,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            gap: 28,
            minHeight: 0,
          }}
        >
          <DiffPanel
            side={before}
            defaultLabel="Before"
            accent={BEFORE_COLOR}
            springValue={beforeSpring}
            itemDelayBase={36}
            fontScale={fontScale}
          />
          <DiffPanel
            side={after}
            defaultLabel="After"
            accent={AFTER_COLOR}
            springValue={afterSpring}
            itemDelayBase={48}
            fontScale={fontScale}
          />
        </div>
      </div>
    </BrandedSlideLayout>
  );
};

const DiffPanel: React.FC<{
  side: DiffSide;
  defaultLabel: string;
  accent: string;
  springValue: number;
  itemDelayBase: number;
  fontScale: number;
}> = ({
  side,
  defaultLabel,
  accent,
  springValue,
  itemDelayBase,
  fontScale,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const label = side.label ?? defaultLabel;
  const items = side.items ?? [];
  const hasItems = items.length > 0;

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        background: PANEL_BG,
        borderRadius: 20,
        border: `1px solid ${accent}33`,
        overflow: "hidden",
        opacity: springValue,
        transform: `translateY(${interpolate(springValue, [0, 1], [28, 0])}px)`,
      }}
    >
      <div
        style={{
          height: 6,
          background: accent,
          flexShrink: 0,
        }}
      />
      <div
        style={{
          padding: "28px 32px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
          flex: 1,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 10,
            background: `${accent}22`,
            color: accent,
            fontSize: 24 * fontScale,
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            fontFamily: "'Geist Mono', 'SF Mono', monospace",
          }}
        >
          {label}
        </div>

        {side.eyebrow ? (
          <div
            style={{
              fontSize: 28 * fontScale,
              fontWeight: 600,
              color: "#e5e7eb",
            }}
          >
            {side.eyebrow}
          </div>
        ) : null}

        {hasItems ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {items.map((item, i) => {
              const s = spring({
                frame: frame - itemDelayBase - i * 10,
                fps,
                config: { damping: 18 },
              });
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [-16, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: accent,
                      flexShrink: 0,
                      marginTop: 14,
                    }}
                  />
                  <div
                    style={{
                      fontSize: 28 * fontScale,
                      color: "#e5e7eb",
                      lineHeight: 1.55,
                    }}
                  >
                    {item}
                  </div>
                </div>
              );
            })}
          </div>
        ) : side.body ? (
          <div
            style={{
              fontSize: 28 * fontScale,
              color: "#e5e7eb",
              lineHeight: 1.7,
              opacity: interpolate(frame, [itemDelayBase, itemDelayBase + 16], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {side.body}
          </div>
        ) : null}
      </div>
    </div>
  );
};

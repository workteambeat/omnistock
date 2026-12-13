"use client";

import { cn } from "@/components/ui/cn";

/**
 * Unicode Charts Component
 * Sparkline, bar charts, and data visualization using Unicode characters
 */

// Block characters for bar charts
const BAR_CHARS = [" ", "▏", "▎", "▍", "▌", "▋", "▊", "▉", "█"];

// Trend indicators
const TREND_CHARS = {
  up: "▲",
  down: "▼",
  flat: "▬",
  upStrong: "▴",
  downStrong: "▾",
};

export interface UnicodeSparklineProps {
  data: number[];
  width?: number;
  color?: "primary" | "success" | "warning" | "danger" | "info" | "muted";
  showMinMax?: boolean;
  showCurrent?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function UnicodeSparkline({
  data,
  width = 50,
  color = "primary",
  showMinMax = false,
  showCurrent = true,
  className,
  ariaLabel,
}: UnicodeSparklineProps) {
  if (!data.length) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const current = data[data.length - 1];

  const colorClasses = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
    muted: "text-muted",
  };

  // Normalize data to 0-1 range
  const normalized = data.map((v) => (v - min) / range);

  // Interpolate to desired width
  const interpolated: number[] = [];
  for (let i = 0; i < width; i++) {
    const idx = (i / (width - 1)) * (normalized.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(i0 + 1, normalized.length - 1);
    const t = idx - i0;
    interpolated.push(normalized[i0] * (1 - t) + normalized[i1] * t);
  }

  // Simplified single-line sparkline using block characters
  const simpleSparkline = interpolated
    .map((v) => BAR_CHARS[Math.min(8, Math.floor(v * 9))])
    .join("");

  return (
    <div className={cn("font-mono", className)} role="img" aria-label={ariaLabel ?? `Sparkline chart showing ${data.length} data points`}>
      <div className={cn(colorClasses[color], "select-none")}>
        <code>{simpleSparkline}</code>
      </div>
      {(showMinMax || showCurrent) && (
        <div className="flex items-center justify-between text-xs text-muted mt-1 font-sans">
          {showMinMax && <span>Min: {min.toFixed(1)}</span>}
          {showCurrent && <span className="font-mono font-semibold">{current.toFixed(1)}</span>}
          {showMinMax && <span>Max: {max.toFixed(1)}</span>}
        </div>
      )}
    </div>
  );
}

export interface UnicodeBarChartProps {
  data: Array<{ label: string; value: number; color?: string }>;
  maxBars?: number;
  showValues?: boolean;
  showLabels?: boolean;
  orientation?: "horizontal" | "vertical";
  className?: string;
  ariaLabel?: string;
}

export function UnicodeBarChart({
  data,
  maxBars = 20,
  showValues = true,
  showLabels = true,
  orientation = "horizontal",
  className,
  ariaLabel,
}: UnicodeBarChartProps) {
  if (!data.length) return null;

  const maxValue = Math.max(...data.map((d) => d.value));
  const sortedData = [...data].sort((a, b) => b.value - a.value).slice(0, maxBars);
  const maxLabelLength = Math.max(...sortedData.map((d) => d.label.length));

  return (
    <div className={cn("font-mono text-sm", className)} role="img" aria-label={ariaLabel ?? "Bar chart"}>
      {orientation === "horizontal" ? (
        <div className="space-y-1">
          {sortedData.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              {showLabels && (
                <span className="text-muted text-right font-sans" style={{ minWidth: `${maxLabelLength}ch` }}>
                  {item.label}
                </span>
              )}
              <span className="text-brand" aria-hidden="true">
                {"█".repeat(Math.max(1, Math.round((item.value / maxValue) * maxBars)))}
                {"░".repeat(maxBars - Math.max(1, Math.round((item.value / maxValue) * maxBars)))}
              </span>
              {showValues && (
                <span className="text-muted font-sans tabular-nums">{item.value.toLocaleString()}</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-end gap-2 h-32">
          {sortedData.map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div
                className="text-brand"
                style={{ height: `${(item.value / maxValue) * 100}%`, minHeight: "4px" }}
                aria-hidden="true"
              >
                {"█".repeat(Math.max(1, Math.round((item.value / maxValue) * maxBars)))}
              </div>
              {showValues && <span className="text-xs text-muted font-sans">{item.value}</span>}
              {showLabels && <span className="text-xs text-muted font-sans whitespace-nowrap">{item.label}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface UnicodeTrendProps {
  current: number;
  previous: number;
  showValue?: boolean;
  className?: string;
}

export function UnicodeTrend({ current, previous, showValue = true, className }: UnicodeTrendProps) {
  const diff = current - previous;
  const pct = previous !== 0 ? ((diff / Math.abs(previous)) * 100) : 0;
  const isUp = diff > 0;
  const isDown = diff < 0;

  const trendChar = isUp ? (Math.abs(pct) > 10 ? TREND_CHARS.upStrong : TREND_CHARS.up) : isDown ? (Math.abs(pct) > 10 ? TREND_CHARS.downStrong : TREND_CHARS.down) : TREND_CHARS.flat;
  const colorClass = isUp ? "text-success" : isDown ? "text-danger" : "text-muted";

  return (
    <span className={cn("inline-flex items-center gap-1 font-mono", className)}>
      <span className={cn(colorClass, "text-lg")} aria-hidden="true">
        {trendChar}
      </span>
      {showValue && (
        <span className={cn(colorClass, "font-semibold tabular-nums")}>
          {isUp ? "+" : ""}{pct.toFixed(1)}%
        </span>
      )}
    </span>
  );
}

export interface UnicodeDonutProps {
  value: number;
  max?: number;
  color?: "primary" | "success" | "warning" | "danger" | "info";
  className?: string;
  label?: string;
}

export function UnicodeDonut({ value, max = 100, color = "primary", className, label }: UnicodeDonutProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  const colorClasses = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
  };

  // Unicode donut using braille patterns
  const chars = ["⠀", "⠂", "⠃", "⠇", "⠏", "⠟", "⠿"];
  const idx = Math.min(6, Math.floor((percentage / 100) * 7));
  const char = chars[idx];

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <span className={cn("font-mono text-3xl", colorClasses[color])} aria-hidden="true">
        {char.repeat(4)}
      </span>
      {label && <span className="text-xs text-muted font-sans">{label}</span>}
      <span className={cn("font-mono font-semibold tabular-nums", colorClasses[color])}>
        {Math.round(percentage)}%
      </span>
    </div>
  );
}
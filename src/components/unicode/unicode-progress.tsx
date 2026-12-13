"use client";

import { cn } from "@/components/ui/cn";

/**
 * Unicode Progress Bar Component
 * Uses Unicode block characters for smooth progress visualization
 * Supports horizontal, vertical, and circular variants
 */

// Unicode block characters for smooth progress
const BLOCKS = {
  empty: "░",
  quarter: "▏",
  half: "▌",
  threeQuarter: "▉",
  full: "█",
  // Alternative set with more granularity
  fine: [" ", "▏", "▎", "▍", "▌", "▋", "▊", "▉", "█"],
  // Braille patterns for very fine progress (8 dots = 256 levels)
  braille: [
    "⠀", "⠁", "⠂", "⠃", "⠄", "⠅", "⠆", "⠇", "⠈", "⠉", "⠊", "⠋", "⠌", "⠍", "⠎", "⠏",
    "⠐", "⠑", "⠒", "⠓", "⠔", "⠕", "⠖", "⠗", "⠘", "⠙", "⠚", "⠛", "⠜", "⠝", "⠞", "⠟",
    "⠠", "⠡", "⠢", "⠣", "⠤", "⠥", "⠦", "⠧", "⠨", "⠩", "⠪", "⠫", "⠬", "⠭", "⠮", "⠯",
    "⠰", "⠱", "⠲", "⠳", "⠴", "⠵", "⠶", "⠷", "⠸", "⠹", "⠺", "⠻", "⠼", "⠽", "⠾", "⠿",
    "⡀", "⡁", "⡂", "⡃", "⡄", "⡅", "⡆", "⡇", "⡈", "⡉", "⡊", "⡋", "⡌", "⡍", "⡎", "⡏",
    "⡐", "⡑", "⡒", "⡓", "⡔", "⡕", "⡖", "⡗", "⡘", "⡙", "⡚", "⡛", "⡜", "⡝", "⡞", "⡟",
    "⡠", "⡡", "⡢", "⡣", "⡤", "⡥", "⡦", "⡧", "⡨", "⡩", "⡪", "⡫", "⡬", "⡭", "⡮", "⡯",
    "⡰", "⡱", "⡲", "⡳", "⡴", "⡵", "⡶", "⡷", "⡸", "⡹", "⡺", "⡻", "⡼", "⡽", "⡾", "⡿",
    "⢀", "⢁", "⢂", "⢃", "⢄", "⢅", "⢆", "⢇", "⢈", "⢉", "⢊", "⢋", "⢌", "⢍", "⢎", "⢏",
    "⢐", "⢑", "⢒", "⢓", "⢔", "⢕", "⢖", "⢗", "⢘", "⢙", "⢚", "⢛", "⢜", "⢝", "⢞", "⢟",
    "⢠", "⢡", "⢢", "⢣", "⢤", "⢥", "⢦", "⢧", "⢨", "⢩", "⢪", "⢫", "⢬", "⢭", "⢮", "⢯",
    "⢰", "⢱", "⢲", "⢳", "⢴", "⢵", "⢶", "⢷", "⢸", "⢹", "⢺", "⢻", "⢼", "⢽", "⢾", "⢿",
    "⣀", "⣁", "⣂", "⣃", "⣄", "⣅", "⣆", "⣇", "⣈", "⣉", "⣊", "⣋", "⣌", "⣍", "⣎", "⣏",
    "⣐", "⣑", "⣒", "⣓", "⣔", "⣕", "⣖", "⣗", "⣘", "⣙", "⣚", "⣛", "⣜", "⣝", "⣞", "⣟",
    "⣠", "⣡", "⣢", "⣣", "⣤", "⣥", "⣦", "⣧", "⣨", "⣩", "⣪", "⣫", "⣬", "⣭", "⣮", "⣯",
    "⣰", "⣱", "⣲", "⣳", "⣴", "⣵", "⣶", "⣷", "⣸", "⣹", "⣺", "⣻", "⣼", "⣽", "⣾", "⣿",
  ],
};

export interface UnicodeProgressProps {
  value: number; // 0-100
  max?: number;
  size?: "sm" | "md" | "lg";
  variant?: "block" | "fine" | "braille" | "gradient";
  showLabel?: boolean;
  label?: string;
  color?: "primary" | "success" | "warning" | "danger" | "info";
  className?: string;
  animated?: boolean;
  stripes?: boolean;
}

export function UnicodeProgress({
  value,
  max = 100,
  size = "md",
  variant = "block",
  showLabel = true,
  label,
  color = "primary",
  className,
  animated = false,
  stripes = false,
}: UnicodeProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  const width = size === "sm" ? 10 : size === "md" ? 20 : 30;

  const colorClasses = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
  };

  const sizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  const getBlockChar = (progress: number): string => {
    switch (variant) {
      case "braille":
        return BLOCKS.braille[Math.min(255, Math.floor((progress / 100) * 255))];
      case "fine":
        return BLOCKS.fine[Math.min(8, Math.floor((progress / 100) * 8))];
      case "gradient": {
        const chars = ["░", "▒", "▓", "█"];
        return chars[Math.min(3, Math.floor((progress / 100) * 4))];
      }
      default: {
        const filled = Math.floor((progress / 100) * width);
        const remainder = (progress / 100) * width - filled;
        let char = BLOCKS.full.repeat(filled);
        if (remainder > 0.75) char += BLOCKS.threeQuarter;
        else if (remainder > 0.5) char += BLOCKS.half;
        else if (remainder > 0.25) char += BLOCKS.quarter;
        char += BLOCKS.empty.repeat(width - filled - (remainder > 0 ? 1 : 0));
        return char;
      }
    }
  };

  const progressChar = variant === "block" ? getBlockChar(percentage) : getBlockChar(percentage);

  return (
    <div className={cn("font-mono", sizeClasses[size], className)}>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            colorClasses[color],
            animated && "transition-all duration-300",
            stripes && "bg-gradient-to-r from-transparent via-current/20 to-transparent bg-[length:20px_100%] animate-[shimmer_1s_linear_infinite]"
          )}
          aria-hidden="true"
        >
          {progressChar}
        </span>
        {showLabel && (
          <span className="text-muted font-sans text-sm tabular-nums" aria-live="polite">
            {label ?? `${Math.round(percentage)}%`}
          </span>
        )}
      </div>
    </div>
  );
}

// Circular progress using Unicode
export interface UnicodeCircularProgressProps {
  value: number;
  max?: number;
  size?: number; // diameter in characters
  strokeWidth?: number;
  color?: "primary" | "success" | "warning" | "danger" | "info";
  className?: string;
  showLabel?: boolean;
  label?: string;
}

export function UnicodeCircularProgress({
  value,
  max = 100,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  size = 8,
  color = "primary",
  className,
  showLabel = true,
  label,
}: UnicodeCircularProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  const colorClasses = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
  };

  const filledSegments = Math.round((percentage / 100) * 4);
  const circle = "◴".repeat(4 - filledSegments) + "◵".repeat(filledSegments);

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <span className={cn("font-mono text-2xl", colorClasses[color])} aria-hidden="true">
        {circle}
      </span>
      {showLabel && (
        <span className="text-xs text-muted font-sans tabular-nums" aria-live="polite">
          {label ?? `${Math.round(percentage)}%`}
        </span>
      )}
    </div>
  );
}

// Spinner using Unicode
export interface UnicodeSpinnerProps {
  size?: "sm" | "md" | "lg";
  color?: "primary" | "success" | "warning" | "danger" | "info" | "muted";
  className?: string;
  speed?: "slow" | "normal" | "fast";
  variant?: "dots" | "line" | "circle" | "braille" | "blocks";
}

export function UnicodeSpinner({
  size = "md",
  color = "primary",
  className,
  speed = "normal",
  variant = "dots",
}: UnicodeSpinnerProps) {
  const colorClasses = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
    muted: "text-muted",
  };

  const sizeClasses = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-2xl",
  };

  const speedClasses = {
    slow: "animate-[spin_1.5s_linear_infinite]",
    normal: "animate-[spin_1s_linear_infinite]",
    fast: "animate-[spin_0.6s_linear_infinite]",
  };

  const spinners = {
    dots: "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏",
    line: "|/-\\",
    circle: "◜◠◝◞◡◟",
    braille: "⠁⠂⠄⡀⢀⠠⠐⠈",
    blocks: "▁▂▃▄▅▆▇█▇▆▅▄▃▂▁",
  };

  const frames = spinners[variant];

  return (
    <span
      className={cn(
        "inline-block font-mono",
        colorClasses[color],
        sizeClasses[size],
        speedClasses[speed],
        className
      )}
      aria-hidden="true"
      role="status"
    >
      {frames}
    </span>
  );
}
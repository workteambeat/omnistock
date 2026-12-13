"use client";

import { cn } from "@/components/ui/cn";
import { useState, useMemo, useCallback } from "react";

/**
 * Unicode Tree View Component
 * Hierarchical tree using Unicode box-drawing characters
 */

// Box drawing characters
const TREE_CHARS = {
  // Light lines
  vertical: "│",
  horizontal: "─",
  teeDown: "┬",
  teeUp: "┴",
  teeRight: "├",
  teeLeft: "┤",
  cross: "┼",
  cornerTL: "┌",
  cornerTR: "┐",
  cornerBL: "└",
  cornerBR: "┘",
  // Heavy lines
  verticalHeavy: "┃",
  horizontalHeavy: "━",
  teeDownHeavy: "┳",
  teeUpHeavy: "┻",
  teeRightHeavy: "┣",
  teeLeftHeavy: "┫",
  crossHeavy: "╋",
  cornerTLHeavy: "┏",
  cornerTRHeavy: "┓",
  cornerBLHeavy: "┗",
  cornerBRHeavy: "┛",
  // Double lines
  verticalDouble: "║",
  horizontalDouble: "═",
  // Rounded
  cornerTLRounded: "╭",
  cornerTRRounded: "╮",
  cornerBLRounded: "╰",
  cornerBRRounded: "╯",
  // Connectors
  continue: "├── ",
  last: "└── ",
  indent: "│   ",
  empty: "    ",
};

export interface TreeNode<T = unknown> {
  id: string;
  label: string;
  children?: TreeNode<T>[];
  data?: T;
  icon?: string;
  badge?: string;
  badgeColor?: "primary" | "success" | "warning" | "danger" | "info";
  disabled?: boolean;
  expanded?: boolean;
  selected?: boolean;
}

export interface UnicodeTreeProps<T = unknown> {
  data: TreeNode<T>[];
  onSelect?: (node: TreeNode<T>) => void;
  onToggle?: (node: TreeNode<T>, expanded: boolean) => void;
  multiSelect?: boolean;
  selectedIds?: string[];
  expandedIds?: string[];
  defaultExpanded?: boolean;
  showIcons?: boolean;
  showBadges?: boolean;
  variant?: "light" | "heavy" | "double" | "rounded" | "ascii";
  className?: string;
  renderNode?: (node: TreeNode<T>, depth: number, isLast: boolean, prefix: string) => React.ReactNode;
}

function getTreeChars(variant: UnicodeTreeProps["variant"] = "light") {
  switch (variant) {
    case "heavy":
      return {
        ...TREE_CHARS,
        vertical: TREE_CHARS.verticalHeavy,
        horizontal: TREE_CHARS.horizontalHeavy,
        teeDown: TREE_CHARS.teeDownHeavy,
        teeUp: TREE_CHARS.teeUpHeavy,
        teeRight: TREE_CHARS.teeRightHeavy,
        teeLeft: TREE_CHARS.teeLeftHeavy,
        cross: TREE_CHARS.crossHeavy,
        cornerTL: TREE_CHARS.cornerTLHeavy,
        cornerTR: TREE_CHARS.cornerTRHeavy,
        cornerBL: TREE_CHARS.cornerBLHeavy,
        cornerBR: TREE_CHARS.cornerBRHeavy,
      };
    case "double":
      return {
        ...TREE_CHARS,
        vertical: TREE_CHARS.verticalDouble,
        horizontal: TREE_CHARS.horizontalDouble,
      };
    case "rounded":
      return {
        ...TREE_CHARS,
        cornerTL: TREE_CHARS.cornerTLRounded,
        cornerTR: TREE_CHARS.cornerTRRounded,
        cornerBL: TREE_CHARS.cornerBLRounded,
        cornerBR: TREE_CHARS.cornerBRRounded,
      };
    case "ascii":
      return {
        ...TREE_CHARS,
        vertical: "|",
        horizontal: "-",
        teeDown: "+",
        teeUp: "+",
        teeRight: "+",
        teeLeft: "+",
        cross: "+",
        cornerTL: "+",
        cornerTR: "+",
        cornerBL: "+",
        cornerBR: "+",
        continue: "+-- ",
        last: "+-- ",
        indent: "|   ",
        empty: "    ",
      };
    default:
      return TREE_CHARS;
  }
}

export function UnicodeTree<T = unknown>({
  data,
  onSelect,
  onToggle,
  selectedIds = [],
  expandedIds = [],
  defaultExpanded = true,
  showIcons = true,
  showBadges = true,
  variant = "light",
  className,
  renderNode,
}: UnicodeTreeProps<T>) {
  const chars = getTreeChars(variant);
  const [internalExpanded, setInternalExpanded] = useState<Set<string>>(
    new Set(expandedIds.length > 0 ? expandedIds : (defaultExpanded ? data.map((d) => d.id) : []))
  );

  const isExpanded = useCallback((id: string) => expandedIds.length > 0 ? expandedIds.includes(id) : internalExpanded.has(id), [expandedIds, internalExpanded]);
  const isSelected = (id: string) => selectedIds.includes(id);

  const toggleNode = (id: string) => {
    setInternalExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    const node = findNode(data, id);
    if (node && onToggle) onToggle(node, !isExpanded(id));
  };

  const selectNode = (node: TreeNode<T>) => {
    if (onSelect) onSelect(node);
  };

  const findNode = (nodes: TreeNode<T>[], id: string): TreeNode<T> | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNode(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const renderTree = useMemo(() => {
    const lines: Array<{ node: TreeNode<T>; depth: number; isLast: boolean; prefix: string }> = [];

    const traverse = (nodes: TreeNode<T>[], depth: number, prefix: string, parentIsLast: boolean[]) => {
      nodes.forEach((node, index) => {
        const isLast = index === nodes.length - 1;
        const newPrefix = prefix + (depth > 0 ? (parentIsLast[depth - 1] ? chars.empty : chars.indent) : "");
        lines.push({ node, depth, isLast, prefix: newPrefix });
        if (node.children && node.children.length > 0 && isExpanded(node.id)) {
          traverse(node.children, depth + 1, newPrefix, [...parentIsLast, isLast]);
        }
      });
    };

    traverse(data, 0, "", []);
    return lines;
  }, [data, chars, isExpanded]);

  return (
    <div className={cn("font-mono text-sm", className)} role="tree" aria-label="Tree view">
      {renderTree.map(({ node, depth, isLast, prefix }, index) => {
        const expanded = isExpanded(node.id);
        const selected = isSelected(node.id);
        const hasChildren = node.children && node.children.length > 0;

        const connector = hasChildren
          ? expanded
            ? chars.teeUp
            : chars.teeDown
          : isLast
          ? chars.cornerBR
          : chars.teeRight;

        const linePrefix = prefix + (depth === 0 ? "" : connector + chars.horizontal.repeat(2) + " ");

        return (
          <div
            key={node.id ?? index}
            className={cn(
              "flex items-center gap-1 px-1 py-0.5 rounded cursor-pointer select-none transition-colors",
              selected && "bg-accent/20",
              node.disabled && "opacity-50 pointer-events-none"
            )}
            role="treeitem"
            aria-expanded={hasChildren ? expanded : undefined}
            aria-selected={selected}
            aria-level={depth + 1}
            onClick={() => !node.disabled && selectNode(node)}
            onDoubleClick={() => hasChildren && !node.disabled && toggleNode(node.id)}
          >
            {hasChildren && (
              <span
                className="text-muted cursor-pointer select-none px-1"
                onClick={(e) => { e.stopPropagation(); toggleNode(node.id); }}
                aria-label={expanded ? "Colapsar" : "Expandir"}
              >
                {expanded ? "▼" : "▶"}
              </span>
            )}
            {!hasChildren && <span className="w-5" aria-hidden="true" />}
            {showIcons && node.icon && <span className="text-muted" aria-hidden="true">{node.icon}</span>}
            <span className={cn("flex-1 truncate", selected && "font-semibold", node.disabled && "text-muted")}>
              {renderNode ? renderNode(node, depth, isLast, linePrefix) : node.label}
            </span>
            {showBadges && node.badge && (
              <span
                className={cn(
                  "px-1.5 py-0.5 text-[10px] font-medium rounded",
                  node.badgeColor === "primary" && "bg-brand/10 text-brand",
                  node.badgeColor === "success" && "bg-success/10 text-success",
                  node.badgeColor === "warning" && "bg-warning/10 text-warning",
                  node.badgeColor === "danger" && "bg-danger/10 text-danger",
                  node.badgeColor === "info" && "bg-brand/10 text-brand"
                )}
              >
                {node.badge}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Breadcrumb component using Unicode
export interface UnicodeBreadcrumbProps {
  items: Array<{ label: string; href?: string; onClick?: () => void; disabled?: boolean }>;
  separator?: string;
  className?: string;
  maxItems?: number;
}

export function UnicodeBreadcrumb({
  items,
  separator = "›",
  className,
  maxItems,
}: UnicodeBreadcrumbProps) {
  const displayItems = maxItems && items.length > maxItems
    ? [...items.slice(0, maxItems - 1), { label: "...", disabled: true }, items[items.length - 1]]
    : items;

  return (
    <nav className={cn("flex items-center gap-1 flex-wrap", className)} aria-label="Breadcrumb">
      <ol className="flex items-center gap-1 flex-wrap">
        {displayItems.map((item, index) => (
          <li key={index} className="flex items-center gap-1">
            {index > 0 && (
              <span className="text-muted" aria-hidden="true">{separator}</span>
            )}
            {item.href ? (
              <a
                href={item.href}
                className={cn(
                  "text-sm transition-colors hover:text-brand",
                  item.disabled && "pointer-events-none opacity-50"
                )}
                aria-current={index === displayItems.length - 1 ? "page" : undefined}
              >
                {item.label}
              </a>
            ) : item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className={cn(
                  "text-sm font-inherit bg-transparent border-0 cursor-pointer transition-colors hover:text-brand",
                  item.disabled && "pointer-events-none opacity-50"
                )}
                aria-current={index === displayItems.length - 1 ? "page" : undefined}
              >
                {item.label}
              </button>
            ) : (
              <span
                className={cn(
                  "text-sm text-muted",
                  index === displayItems.length - 1 && "font-medium text-foreground"
                )}
                aria-current={index === displayItems.length - 1 ? "page" : undefined}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Status indicator using Unicode
export interface UnicodeStatusProps {
  status: "success" | "warning" | "danger" | "info" | "pending" | "idle";
  label?: string;
  size?: "sm" | "md" | "lg";
  pulse?: boolean;
  className?: string;
}

export function UnicodeStatus({
  status,
  label,
  size = "md",
  pulse = false,
  className,
}: UnicodeStatusProps) {
  const icons = {
    success: "●",
    warning: "◐",
    danger: "●",
    info: "●",
    pending: "◑",
    idle: "○",
  };

  const colors = {
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
    pending: "text-warning",
    idle: "text-muted",
  };

  const sizeClasses = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  return (
    <span className={cn("inline-flex items-center gap-1", sizeClasses[size], className)}>
      <span
        className={cn(
          colors[status],
          pulse && status !== "idle" && status !== "success" && "animate-pulse"
        )}
        aria-hidden="true"
      >
        {icons[status]}
      </span>
      {label && <span className="font-sans">{label}</span>}
    </span>
  );
}

// Loading dots using Unicode
export interface UnicodeLoadingProps {
  variant?: "dots" | "bars" | "pulse" | "wave" | "spin";
  color?: "primary" | "success" | "warning" | "danger" | "info" | "muted";
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}

export function UnicodeLoading({
  variant = "dots",
  color = "primary",
  size = "md",
  className,
  label,
}: UnicodeLoadingProps) {
  const colors = {
    primary: "text-brand",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-brand",
    muted: "text-muted",
  };

  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  const variants = {
    dots: "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏",
    bars: "▁▂▃▄▅▆▇█▇▆▅▄▃▂▁",
    pulse: "●○●○●○●○",
    wave: "▁▂▃▄▅▆▇█▇▆▅▄▃▂▁",
    spin: "◜◠◝◞◡◟",
  };

  return (
    <span className={cn("inline-flex items-center gap-1 font-mono", colors[color], sizeClasses[size], className)}>
      <span className="animate-[spin_1s_linear_infinite]" aria-hidden="true">
        {variants[variant]}
      </span>
      {label && <span className="font-sans">{label}</span>}
    </span>
  );
}
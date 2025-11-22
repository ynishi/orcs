/**
 * Ambient UI Type Definitions
 *
 * Core types for the Symbiotic Stream UI ambient interaction system.
 */

/**
 * Color categories for Index Seals (visual indicators)
 */
export enum ColorCategory {
  Error = 'red',      // 🔴 Errors, issues requiring attention
  Summary = 'blue',   // 🔵 Summaries, documentation, knowledge
  Completed = 'green',// 🟢 Completed artifacts, successful outcomes
  WIP = 'yellow',     // 🟡 Work in progress, drafts
  System = 'purple'   // 🟣 System notifications, Butler reports
}

/**
 * Zen Mode configuration
 */
export interface ZenModeConfig {
  /** Whether Zen Mode is active (minimal display) */
  enabled: boolean;
  /** Whether to show metadata on hover */
  peekOnHover: boolean;
  /** Whether to show metadata on keyboard modifier (Cmd/Ctrl) */
  peekOnModifier: boolean;
}

/**
 * Peek state for progressive disclosure
 */
export interface PeekState {
  /** Whether peek overlay is visible */
  isVisible: boolean;
  /** Opacity level for watermark effect (0.0 - 1.0) */
  opacity: number;
  /** Trigger source (hover, keyboard, etc.) */
  trigger?: 'hover' | 'keyboard' | 'manual';
}

/**
 * Animation configuration for spring-based physics
 */
export interface SpringConfig {
  /** Stiffness of the spring (higher = faster) */
  stiffness: number;
  /** Damping factor (higher = less oscillation) */
  damping: number;
  /** Mass of the animated object */
  mass?: number;
}

/**
 * Default spring presets for common animations
 */
export const SpringPresets = {
  gentle: { stiffness: 120, damping: 14 } as SpringConfig,
  default: { stiffness: 300, damping: 30 } as SpringConfig,
  snappy: { stiffness: 400, damping: 25 } as SpringConfig,
  stiff: { stiffness: 500, damping: 35 } as SpringConfig,
} as const;

/**
 * Launcher types.
 *
 * Configuration for the floating Launcher UI, linking SlashCommands
 * with StartSessionSettings.
 */

/**
 * How dropped files should be handled.
 */
export type FileAttachTarget = 'message' | 'workspace' | 'both';

/**
 * File handling configuration for drag & drop.
 */
export interface FileHandling {
  /** Where to attach dropped files */
  attachTo: FileAttachTarget;
  /** Automatically analyze file type */
  autoAnalyze: boolean;
}

/**
 * How to display execution results.
 */
export type ResultDisplay = 'popover' | 'notification' | 'open_session';

/**
 * A slot in the Launcher IconBar.
 */
export interface LauncherSlot {
  /** Slot identifier */
  slotId: string;
  /** Reference to SlashCommand by name */
  slashCommandName: string;
  /** Optional StartSessionSetting ID */
  startSessionSettingId?: string;

  // === UI Overrides ===
  /** Custom icon */
  icon?: string;
  /** Custom description/tooltip */
  description?: string;
  /** Custom color */
  color?: string;

  // === Launcher-specific Settings ===
  /** How to handle dropped files */
  fileHandling?: FileHandling;
  /** How to display results */
  resultDisplay: ResultDisplay;
  /** Auto-copy result to clipboard */
  autoCopyResult: boolean;
}

/**
 * Display mode for the Launcher.
 */
export type LauncherDisplayMode = 'floating' | 'menu_bar' | 'both';

/**
 * Global Launcher configuration.
 */
export interface LauncherConfig {
  /** Configured slots */
  slots: LauncherSlot[];
  /** Maximum visible slots in IconBar */
  maxVisibleSlots: number;
  /** Display mode */
  displayMode: LauncherDisplayMode;
  /** Global shortcut */
  globalShortcut?: string;
  /** Auto-hide seconds (0 = disabled) */
  autoHideSeconds: number;
}

/**
 * Create a default FileHandling config.
 */
export function createDefaultFileHandling(): FileHandling {
  return {
    attachTo: 'message',
    autoAnalyze: true,
  };
}

/**
 * Create a new LauncherSlot.
 */
export function createLauncherSlot(
  slotId: string,
  slashCommandName: string,
  overrides?: Partial<LauncherSlot>
): LauncherSlot {
  return {
    slotId,
    slashCommandName,
    resultDisplay: 'popover',
    autoCopyResult: false,
    ...overrides,
  };
}

/**
 * Create a default LauncherConfig.
 */
export function createDefaultLauncherConfig(): LauncherConfig {
  return {
    slots: [
      createLauncherSlot('1', 'review', { icon: '🔍' }),
      createLauncherSlot('2', 'summarize', {
        icon: '📝',
        startSessionSettingId: 'setting-quick-summary',
      }),
      createLauncherSlot('3', 'translate', { icon: '🌐' }),
      createLauncherSlot('4', 'chat', { icon: '💬' }),
      createLauncherSlot('5', 'clipboard', { icon: '📋' }),
    ],
    maxVisibleSlots: 5,
    displayMode: 'floating',
    globalShortcut: 'Cmd+Shift+O',
    autoHideSeconds: 0,
  };
}

/**
 * Get visible slots from config.
 */
export function getVisibleSlots(config: LauncherConfig): LauncherSlot[] {
  return config.slots.slice(0, config.maxVisibleSlots);
}

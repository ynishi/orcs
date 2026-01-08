/**
 * Hook for managing LauncherConfig state.
 *
 * Provides loading, saving, and slot management for the Launcher UI.
 */

import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { LauncherConfig, LauncherSlot } from '../types/launcher';
import { createDefaultLauncherConfig, getVisibleSlots } from '../types/launcher';

export interface UseLauncherConfigResult {
  /** Current launcher config */
  config: LauncherConfig;
  /** Visible slots (limited by maxVisibleSlots) */
  visibleSlots: LauncherSlot[];
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  error: string | null;
  /** Reload config from backend */
  reload: () => Promise<void>;
  /** Save entire config */
  saveConfig: (config: LauncherConfig) => Promise<void>;
  /** Update a single slot */
  updateSlot: (slot: LauncherSlot) => Promise<void>;
  /** Remove a slot by ID */
  removeSlot: (slotId: string) => Promise<void>;
  /** Add a new slot */
  addSlot: (slot: LauncherSlot) => Promise<void>;
  /** Reorder slots */
  reorderSlots: (fromIndex: number, toIndex: number) => Promise<void>;
}

export function useLauncherConfig(): UseLauncherConfigResult {
  const [config, setConfig] = useState<LauncherConfig>(createDefaultLauncherConfig());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const loadedConfig = await invoke<LauncherConfig>('get_launcher_config');
      setConfig(loadedConfig);
    } catch (e) {
      console.error('[useLauncherConfig] Failed to load config:', e);
      setError(String(e));
      // Use default config on error
      setConfig(createDefaultLauncherConfig());
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveConfig = useCallback(async (newConfig: LauncherConfig) => {
    try {
      await invoke('save_launcher_config', { config: newConfig });
      setConfig(newConfig);
      setError(null);
    } catch (e) {
      console.error('[useLauncherConfig] Failed to save config:', e);
      setError(String(e));
      throw e;
    }
  }, []);

  const updateSlot = useCallback(async (slot: LauncherSlot) => {
    try {
      await invoke('update_launcher_slot', { slot });
      // Update local state
      setConfig((prev) => ({
        ...prev,
        slots: prev.slots.map((s) => (s.slotId === slot.slotId ? slot : s)),
      }));
      setError(null);
    } catch (e) {
      console.error('[useLauncherConfig] Failed to update slot:', e);
      setError(String(e));
      throw e;
    }
  }, []);

  const removeSlot = useCallback(async (slotId: string) => {
    try {
      await invoke('remove_launcher_slot', { slotId });
      // Update local state
      setConfig((prev) => ({
        ...prev,
        slots: prev.slots.filter((s) => s.slotId !== slotId),
      }));
      setError(null);
    } catch (e) {
      console.error('[useLauncherConfig] Failed to remove slot:', e);
      setError(String(e));
      throw e;
    }
  }, []);

  const addSlot = useCallback(async (slot: LauncherSlot) => {
    const newConfig = {
      ...config,
      slots: [...config.slots, slot],
    };
    await saveConfig(newConfig);
  }, [config, saveConfig]);

  const reorderSlots = useCallback(async (fromIndex: number, toIndex: number) => {
    const newSlots = [...config.slots];
    const [removed] = newSlots.splice(fromIndex, 1);
    newSlots.splice(toIndex, 0, removed);

    const newConfig = {
      ...config,
      slots: newSlots,
    };
    await saveConfig(newConfig);
  }, [config, saveConfig]);

  // Load config on mount
  useEffect(() => {
    reload();
  }, [reload]);

  return {
    config,
    visibleSlots: getVisibleSlots(config),
    isLoading,
    error,
    reload,
    saveConfig,
    updateSlot,
    removeSlot,
    addSlot,
    reorderSlots,
  };
}

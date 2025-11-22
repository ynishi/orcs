/**
 * useZenMode Hook
 *
 * Manages Zen Mode state and configuration.
 */

import { useState, useCallback } from 'react';
import { ZenModeConfig } from '../types';

const defaultConfig: ZenModeConfig = {
  enabled: true,
  peekOnHover: true,
  peekOnModifier: true,
};

export function useZenMode(initialConfig?: Partial<ZenModeConfig>) {
  const [config, setConfig] = useState<ZenModeConfig>({
    ...defaultConfig,
    ...initialConfig,
  });

  const toggleZenMode = useCallback(() => {
    setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
  }, []);

  const updateConfig = useCallback((updates: Partial<ZenModeConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  return {
    config,
    isEnabled: config.enabled,
    toggleZenMode,
    updateConfig,
  };
}

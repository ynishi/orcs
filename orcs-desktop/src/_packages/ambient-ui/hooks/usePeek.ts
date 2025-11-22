/**
 * usePeek Hook
 *
 * Manages peek state for progressive disclosure.
 */

import { useState, useCallback, useEffect } from 'react';
import { PeekState } from '../types';

interface UsePeekOptions {
  /** Enable peek on hover */
  enableHover?: boolean;
  /** Enable peek on keyboard modifier */
  enableModifier?: boolean;
  /** Default opacity */
  opacity?: number;
}

export function usePeek(options: UsePeekOptions = {}) {
  const {
    enableModifier = true,
    opacity = 0.7,
  } = options;

  const [peekState, setPeekState] = useState<PeekState>({
    isVisible: false,
    opacity,
  });

  const showPeek = useCallback(
    (trigger: PeekState['trigger'] = 'manual') => {
      setPeekState({ isVisible: true, opacity, trigger });
    },
    [opacity]
  );

  const hidePeek = useCallback(() => {
    setPeekState((prev) => ({ ...prev, isVisible: false }));
  }, []);

  const togglePeek = useCallback(() => {
    setPeekState((prev) => ({
      ...prev,
      isVisible: !prev.isVisible,
      trigger: 'manual',
    }));
  }, []);

  // Keyboard modifier listener
  useEffect(() => {
    if (!enableModifier) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        showPeek('keyboard');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Meta' || e.key === 'Control') {
        hidePeek();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [enableModifier, showPeek, hidePeek]);

  return {
    peekState,
    showPeek,
    hidePeek,
    togglePeek,
    isVisible: peekState.isVisible,
  };
}

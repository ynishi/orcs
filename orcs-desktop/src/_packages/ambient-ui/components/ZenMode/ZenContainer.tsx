/**
 * ZenContainer Component
 *
 * Wraps content in Zen Mode behavior - minimal information display
 * with progressive disclosure on demand.
 */

import { ReactNode, useState } from 'react';
import { PeekOverlay } from './PeekOverlay';
import { ZenModeConfig } from '../../types';

interface ZenContainerProps {
  /** Content to display */
  children: ReactNode;
  /** Metadata to show on peek */
  metadata?: ReactNode;
  /** Zen mode configuration */
  config?: Partial<ZenModeConfig>;
  /** Optional className */
  className?: string;
}

const defaultConfig: ZenModeConfig = {
  enabled: true,
  peekOnHover: true,
  peekOnModifier: true,
};

export function ZenContainer({
  children,
  metadata,
  config = {},
  className = '',
}: ZenContainerProps) {
  const [isPeeking, setIsPeeking] = useState(false);
  const [modifierPressed, setModifierPressed] = useState(false);

  const finalConfig = { ...defaultConfig, ...config };

  const handleMouseEnter = () => {
    if (finalConfig.enabled && finalConfig.peekOnHover) {
      setIsPeeking(true);
    }
  };

  const handleMouseLeave = () => {
    if (finalConfig.peekOnHover && !modifierPressed) {
      setIsPeeking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (finalConfig.enabled && finalConfig.peekOnModifier) {
      if (e.metaKey || e.ctrlKey) {
        setModifierPressed(true);
        setIsPeeking(true);
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === 'Meta' || e.key === 'Control') {
      setModifierPressed(false);
      if (finalConfig.peekOnHover) {
        // Keep peeking if still hovering
      } else {
        setIsPeeking(false);
      }
    }
  };

  if (!finalConfig.enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      className={`zen-container ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      tabIndex={0}
      style={{ position: 'relative' }}
    >
      {children}
      {metadata && (
        <PeekOverlay visible={isPeeking} opacity={0.7}>
          {metadata}
        </PeekOverlay>
      )}
    </div>
  );
}

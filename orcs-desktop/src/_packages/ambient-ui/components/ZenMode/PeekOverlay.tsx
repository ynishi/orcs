/**
 * PeekOverlay Component
 *
 * Displays metadata with a watermark-style overlay effect.
 * Used within ZenContainer for progressive disclosure.
 */

import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PeekOverlayProps {
  /** Whether the overlay is visible */
  visible: boolean;
  /** Opacity level (0.0 - 1.0) */
  opacity?: number;
  /** Content to display */
  children: ReactNode;
  /** Optional className */
  className?: string;
}

export function PeekOverlay({
  visible,
  opacity = 0.7,
  children,
  className = '',
}: PeekOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`peek-overlay ${className}`}
          initial={{ opacity: 0 }}
          animate={{ opacity }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            padding: '8px',
            pointerEvents: 'none',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ pointerEvents: 'auto' }}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

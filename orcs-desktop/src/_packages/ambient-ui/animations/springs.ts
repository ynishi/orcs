/**
 * Spring Animation System
 *
 * Physics-based spring animations for natural motion.
 * Designed for sub-16ms response times.
 */

import { SpringConfig, SpringPresets } from '../types';

/**
 * Get spring config for framer-motion
 */
export function getSpringConfig(preset: keyof typeof SpringPresets): SpringConfig {
  return SpringPresets[preset];
}

/**
 * Create custom spring transition config for framer-motion
 */
export function createSpringTransition(config: SpringConfig) {
  return {
    type: 'spring' as const,
    ...config,
  };
}

/**
 * Default spring transition (optimized for most UI interactions)
 */
export const defaultSpring = createSpringTransition(SpringPresets.default);

/**
 * Gentle spring for smooth, slow animations
 */
export const gentleSpring = createSpringTransition(SpringPresets.gentle);

/**
 * Snappy spring for quick, responsive animations
 */
export const snappySpring = createSpringTransition(SpringPresets.snappy);

/**
 * Stiff spring for immediate, firm animations
 */
export const stiffSpring = createSpringTransition(SpringPresets.stiff);

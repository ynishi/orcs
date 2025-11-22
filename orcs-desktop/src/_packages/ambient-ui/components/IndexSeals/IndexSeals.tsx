/**
 * IndexSeals Component
 *
 * Displays a thin vertical color-coded indicator on the left edge
 * of messages and files for quick visual categorization.
 */

import { ColorCategory } from '../../types';

interface IndexSealsProps {
  /** Color category determining the seal color */
  category: ColorCategory;
  /** Optional custom className */
  className?: string;
}

const categoryColors: Record<ColorCategory, string> = {
  [ColorCategory.Error]: '#ef4444',      // red-500
  [ColorCategory.Summary]: '#3b82f6',    // blue-500
  [ColorCategory.Completed]: '#10b981',  // green-500
  [ColorCategory.WIP]: '#f59e0b',        // yellow-500
  [ColorCategory.System]: '#8b5cf6',     // purple-500
};

export function IndexSeals({ category, className = '' }: IndexSealsProps) {
  const color = categoryColors[category];

  return (
    <div
      className={`index-seal ${className}`}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: '3px',
        backgroundColor: color,
        transition: 'background-color 0.2s ease',
      }}
      aria-label={`Category: ${category}`}
      role="presentation"
    />
  );
}

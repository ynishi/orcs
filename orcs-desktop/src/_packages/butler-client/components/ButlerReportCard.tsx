/**
 * ButlerReportCard Component
 *
 * Displays Butler task results with actionable UI elements.
 */

import { useState } from 'react';
import { ColorCategory } from '@ambient-ui';
import { ButlerReport } from '../types';

interface ButlerReportCardProps {
  report: ButlerReport;
  onApply?: () => void;
  onCopy?: () => void;
  onRetry?: () => void;
  onSaveTemplate?: () => void;
}

export function ButlerReportCard({
  report,
  onApply,
  onCopy,
  onRetry,
  onSaveTemplate,
}: ButlerReportCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '8px',
        backgroundColor: '#f9fafb',
        borderLeft: `4px solid ${getCategoryColor(ColorCategory.System)}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
        }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
            🤖 Butler Report
          </h3>
          <p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>
            {report.summary}
          </p>
        </div>
        <button
          style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer',
          }}
        >
          {isExpanded ? '▼' : '▶'}
        </button>
      </div>

      {isExpanded && (
        <div style={{ marginTop: '16px' }}>
          <div
            style={{
              backgroundColor: 'white',
              padding: '12px',
              borderRadius: '4px',
              marginBottom: '12px',
            }}
          >
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(report.details, null, 2)}
            </pre>
          </div>

          {report.actionable && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {onApply && (
                <button onClick={onApply} style={actionButtonStyle}>
                  ✓ Apply Changes
                </button>
              )}
              {onCopy && (
                <button onClick={onCopy} style={actionButtonStyle}>
                  📋 Copy Result
                </button>
              )}
              {onRetry && (
                <button onClick={onRetry} style={actionButtonStyle}>
                  🔄 Retry
                </button>
              )}
              {onSaveTemplate && (
                <button onClick={onSaveTemplate} style={actionButtonStyle}>
                  💾 Save Template
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const actionButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  borderRadius: '4px',
  border: '1px solid #d1d5db',
  backgroundColor: 'white',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 500,
};

function getCategoryColor(category: ColorCategory): string {
  const colors: Record<ColorCategory, string> = {
    [ColorCategory.Error]: '#ef4444',
    [ColorCategory.Summary]: '#3b82f6',
    [ColorCategory.Completed]: '#10b981',
    [ColorCategory.WIP]: '#f59e0b',
    [ColorCategory.System]: '#8b5cf6',
  };
  return colors[category];
}

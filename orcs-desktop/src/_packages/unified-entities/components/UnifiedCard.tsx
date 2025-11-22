/**
 * UnifiedCard Component
 *
 * Renders any entity (Message, File, Task, etc.) with a consistent UI.
 */

import { IndexSeals, ZenContainer } from '@ambient-ui';
import { TypedEntity } from '../types';

interface UnifiedCardProps {
  entity: TypedEntity;
  showMetadata?: boolean;
  className?: string;
}

export function UnifiedCard({
  entity,
  showMetadata = true,
  className = '',
}: UnifiedCardProps) {
  const metadata = entity.metadata;
  const tags = entity.getTags();
  const category = entity.getColorCategory();

  const metadataContent = showMetadata ? (
    <div className="entity-metadata">
      <p>Type: {entity.entityType}</p>
      <p>Tags: {tags.join(', ') || 'None'}</p>
      <p>Created: {metadata.createdAt.toLocaleDateString()}</p>
    </div>
  ) : undefined;

  return (
    <ZenContainer
      metadata={metadataContent}
      className={`unified-card ${className}`}
    >
      <div style={{ position: 'relative', padding: '16px' }}>
        <IndexSeals category={category} />
        <div style={{ marginLeft: '12px' }}>{entity.render()}</div>
      </div>
    </ZenContainer>
  );
}

/**
 * Message Entity Adapter
 *
 * Adapts Message type to UnifiedEntity interface.
 */

// @ts-expect-error - React is used for JSX
import React from 'react';
import { TypedEntity, EntityType, EntityMetadata } from '../types';
import { createSearchable, extractKeywords } from '../traits/Searchable';
import { createTaggable, autoCategorize } from '../traits/Taggable';

// Placeholder for actual Message type (import from your types)
interface Message {
  id: string;
  content: string;
  timestamp: string;
  role: 'user' | 'assistant' | 'system';
}

/**
 * Adapt a Message to UnifiedEntity
 */
export function adaptMessage(message: Message): TypedEntity {
  // State management (in real implementation, use state management solution)
  let tags: string[] = [];
  let colorCategory = autoCategorize(message.content);

  const metadata: EntityMetadata = {
    id: message.id,
    createdAt: new Date(message.timestamp),
    tags,
    colorCategory,
  };

  const searchable = createSearchable(
    () => message.content,
    () => ({
      title: message.content.slice(0, 50),
      description: message.content.slice(50, 150),
      keywords: extractKeywords(message.content),
      category: message.role,
    })
  );

  const taggable = createTaggable(
    tags,
    colorCategory,
    (newTags) => {
      tags = newTags;
      metadata.tags = newTags;
    },
    (newCategory) => {
      colorCategory = newCategory;
      metadata.colorCategory = newCategory;
    }
  );

  return {
    entityType: EntityType.Message,
    metadata,
    ...searchable,
    ...taggable,
    render: () => <div>{message.content}</div>,
  };
}

/**
 * Unified Entity Type Definitions
 *
 * Provides unified interfaces for Messages and Files to enable
 * entity-agnostic rendering and manipulation.
 */

import { ColorCategory } from '@ambient-ui';

/**
 * Base metadata shared by all entities
 */
export interface EntityMetadata {
  id: string;
  createdAt: Date;
  updatedAt?: Date;
  tags: string[];
  colorCategory: ColorCategory;
}

/**
 * Searchable trait - entities that can be searched
 */
export interface Searchable {
  getSearchContent(): string;
  getSearchMetadata(): SearchMetadata;
}

/**
 * Search metadata for indexing
 */
export interface SearchMetadata {
  title: string;
  description?: string;
  keywords: string[];
  category: string;
}

/**
 * Taggable trait - entities that can be tagged
 */
export interface Taggable {
  getTags(): string[];
  addTag(tag: string): void;
  removeTag(tag: string): void;
  getColorCategory(): ColorCategory;
  setColorCategory(category: ColorCategory): void;
}

/**
 * Unified entity interface combining all traits
 */
export interface UnifiedEntity extends Searchable, Taggable {
  metadata: EntityMetadata;
  render(): React.ReactNode;
}

/**
 * Entity type discriminator
 */
export enum EntityType {
  Message = 'message',
  File = 'file',
  Task = 'task',
  Session = 'session',
}

/**
 * Base entity with type information
 */
export interface TypedEntity extends UnifiedEntity {
  entityType: EntityType;
}

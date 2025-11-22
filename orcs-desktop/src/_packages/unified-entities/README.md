# @unified-entities

Unified Entity System for ORCS Symbiotic Stream UI.

Provides unified interfaces and rendering for Messages, Files, Tasks, and other entities in the stream.

## Features

- **Unified Interface**: Single interface for all entity types (Messages, Files, etc.)
- **Trait System**: Searchable and Taggable traits for consistent behavior
- **Auto-categorization**: Automatic color categorization based on content
- **Entity Adapters**: Convert existing types to unified entities
- **Unified Rendering**: Single component for all entity types

## Usage

### Adapting Entities

```tsx
import { adaptMessage, UnifiedCard } from '@unified-entities';

const message = {
  id: '1',
  content: 'Hello world',
  timestamp: new Date().toISOString(),
  role: 'user',
};

const entity = adaptMessage(message);

<UnifiedCard entity={entity} />;
```

### Using Traits

```tsx
import { TypedEntity } from '@unified-entities';

function MyComponent({ entity }: { entity: TypedEntity }) {
  // Searchable
  const content = entity.getSearchContent();
  const metadata = entity.getSearchMetadata();

  // Taggable
  const tags = entity.getTags();
  entity.addTag('important');
  const category = entity.getColorCategory();
}
```

### Auto-categorization

```tsx
import { autoCategorize } from '@unified-entities';

const category = autoCategorize('Error: Failed to connect');
// Returns ColorCategory.Error
```

## Trait Interfaces

### Searchable

Entities that can be searched and indexed.

```typescript
interface Searchable {
  getSearchContent(): string;
  getSearchMetadata(): SearchMetadata;
}
```

### Taggable

Entities that can be tagged and categorized.

```typescript
interface Taggable {
  getTags(): string[];
  addTag(tag: string): void;
  removeTag(tag: string): void;
  getColorCategory(): ColorCategory;
  setColorCategory(category: ColorCategory): void;
}
```

## Entity Types

- **Message**: Chat messages
- **File**: File entities
- **Task**: Task items
- **Session**: Session records

## Dependencies

- `@ambient-ui`: For IndexSeals and ZenMode integration
- `react`: ^19.1.0

## Development Rules

- All exports MUST go through `index.ts` (Public API)
- New entity types should implement both Searchable and Taggable
- Use adapters for converting existing types to UnifiedEntity
- Auto-categorization logic can be customized per entity type

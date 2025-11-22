# @ambient-ui

Ambient UI System for ORCS Symbiotic Stream UI.

Provides minimal, progressive disclosure-based UI components following Zen Mode design principles.

## Features

- **Index Seals**: Color-coded visual indicators for quick categorization
- **Zen Mode**: Minimal information display with progressive disclosure
- **Peek Interaction**: Metadata reveals on hover or keyboard modifier
- **Spring Animations**: Physics-based animations for natural motion (<16ms response)

## Usage

### IndexSeals

```tsx
import { IndexSeals, ColorCategory } from '@ambient-ui';

<div style={{ position: 'relative' }}>
  <IndexSeals category={ColorCategory.Error} />
  <YourContent />
</div>
```

### ZenMode & Peek

```tsx
import { ZenContainer } from '@ambient-ui';

<ZenContainer
  metadata={
    <div>
      <p>Tags: #important #urgent</p>
      <p>Created: 2025-11-23</p>
    </div>
  }
  config={{
    enabled: true,
    peekOnHover: true,
    peekOnModifier: true,
  }}
>
  <YourContent />
</ZenContainer>
```

### Hooks

```tsx
import { useZenMode, usePeek } from '@ambient-ui';

function MyComponent() {
  const { config, toggleZenMode } = useZenMode();
  const { isVisible, showPeek, hidePeek } = usePeek();

  // Your component logic
}
```

### Spring Animations

```tsx
import { motion } from 'framer-motion';
import { defaultSpring, snappySpring } from '@ambient-ui';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={defaultSpring}
>
  Content
</motion.div>
```

## Color Categories

- 🔴 **Error**: Errors, issues requiring attention
- 🔵 **Summary**: Summaries, documentation, knowledge
- 🟢 **Completed**: Completed artifacts, successful outcomes
- 🟡 **WIP**: Work in progress, drafts
- 🟣 **System**: System notifications, Butler reports

## Design Principles

1. **Minimal by Default**: Show only essential information
2. **Progressive Disclosure**: Reveal details on demand
3. **Natural Motion**: Physics-based animations for intuitive feedback
4. **Sub-16ms Response**: Maintain 60fps for all interactions
5. **Accessibility**: Keyboard navigation and screen reader support

## Dependencies

- `react`: ^19.1.0
- `framer-motion`: Required for spring animations

## Development Rules

- All exports MUST go through `index.ts` (Public API)
- Internal implementation changes should NOT affect public API
- No direct imports of internal modules from outside this package
- Use `@ambient-ui` alias for imports

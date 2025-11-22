# Inner Packages - Development Rules

This directory contains **inner packages** - logically separated modules within the monolithic `orcs-desktop` application, following **Approach B** architecture.

## 📦 Package Structure

```
_packages/
├── ambient-ui/          # Ambient UI System (Index Seals, Zen Mode, Peek)
├── unified-entities/    # Unified Entity System (Searchable, Taggable traits)
└── butler-client/       # Butler Client SDK (async task execution)
```

## 🎯 Design Principles

### 1. Clear Boundaries
- Each package is a **logically independent module**
- Packages have clear **Public APIs** (`index.ts`)
- Internal implementation is **hidden**

### 2. Import Rules

#### ✅ CORRECT - Import through Public API
```typescript
import { IndexSeals, ColorCategory } from '@ambient-ui';
import { UnifiedCard, adaptMessage } from '@unified-entities';
import { useButlerTask } from '@butler-client';
```

#### ❌ INCORRECT - Direct import of internals
```typescript
// DO NOT DO THIS
import { IndexSeals } from '@ambient-ui/components/IndexSeals/IndexSeals';
import { autoCategorize } from '@unified-entities/traits/Taggable';
```

### 3. Dependency Rules

#### Package Dependencies (allowed)
```
@unified-entities → @ambient-ui ✅
@butler-client → @ambient-ui ✅
```

#### External Code Dependencies (controlled)
```
src/components/ → @ambient-ui ✅
src/components/ → @unified-entities ✅
src/components/ → @butler-client ✅
```

#### Prohibited
- Circular dependencies between packages ❌
- Bypassing Public APIs ❌
- Importing non-exported internals ❌

## 📝 Public API Management

Every package MUST have an `index.ts` that defines its Public API:

```typescript
// @ambient-ui/index.ts
export * from './types';
export * from './components';
export * from './hooks';
export * from './animations';
```

**Rules:**
- Only export what external code needs
- Keep internal utilities private
- Document all exported symbols
- Breaking changes require major version bump (if we version packages later)

## 🏗️ Adding New Packages

When creating a new inner package:

1. **Create directory structure:**
   ```bash
   mkdir -p orcs-desktop/src/_packages/my-package/{components,hooks,types}
   ```

2. **Add to `tsconfig.json`:**
   ```json
   {
     "compilerOptions": {
       "paths": {
         "@my-package": ["./src/_packages/my-package/index.ts"],
         "@my-package/*": ["./src/_packages/my-package/*"]
       }
     }
   }
   ```

3. **Add to `vite.config.ts`:**
   ```typescript
   resolve: {
     alias: {
       "@my-package": path.resolve(__dirname, "./src/_packages/my-package"),
     }
   }
   ```

4. **Create `index.ts` (Public API):**
   ```typescript
   export * from './types';
   export * from './components';
   // ...
   ```

5. **Add `README.md` documenting the package**

## 🔍 Code Review Checklist

When reviewing code that touches `_packages/`:

- [ ] Are all imports going through Public APIs (`@package-name`)?
- [ ] Is the Public API minimal and well-documented?
- [ ] Are internal implementation details hidden?
- [ ] Is there no circular dependency?
- [ ] Does the package have proper TypeScript types?
- [ ] Are there tests for exported functionality?

## 🚀 Migration Path

If a package grows too large or needs independent versioning:

1. **Extract to npm workspace:**
   ```
   /packages/ambient-ui/
   /packages/unified-entities/
   ```

2. **Publish independently (optional)**

3. **Update imports:**
   ```typescript
   import { IndexSeals } from 'ambient-ui';  // now from node_modules
   ```

This migration path is **easy** because we already have clear boundaries.

## 🛠️ Development Tools

### Check for violations:
```bash
# Find direct imports of package internals
grep -r "from '@ambient-ui/" src/ --exclude-dir=_packages
```

### Validate Public API:
```bash
# Ensure all exports go through index.ts
npm run check
```

## 📚 Further Reading

- [ORCS Symbiotic UI Concept](../../../../docs/ORCS_Symbiotic_UI_Concept.md)
- Individual package READMEs:
  - [ambient-ui/README.md](./ambient-ui/README.md)
  - [unified-entities/README.md](./unified-entities/README.md)
  - [butler-client/README.md](./butler-client/README.md)

---

## ⚠️ Important Reminders

1. **Respect Package Boundaries**: Treat each package as if it were a separate npm module
2. **Keep Public APIs Stable**: Changes to `index.ts` affect all consumers
3. **Document Everything**: Public API changes must be documented
4. **Test at Boundaries**: Test public API thoroughly, not internals

By following these rules, we maintain **modularity** without the overhead of npm workspaces, while preserving the **option to split** packages later if needed.

# Prosera Standard Components

This directory contains **PROTECTED** standard infrastructure components for the Prosera Component Library.

## ⚠️ IMPORTANT: These Components Are Protected

These components are **NON-NEGOTIABLE** and **MUST NOT** be modified, deleted, or replaced. They ensure consistency across all PM prototypes and provide core framework functionality.

## Standard Components

### `user00_sidebar-branding.tsx`
Core sidebar branding component that displays the logo and app name.

**Usage:**
```tsx
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"
<User00SidebarBranding href="/" />
```

### `user00_dark-mode-toggle.tsx`
Global dark mode toggle functionality for theme switching.

**Usage:**
```tsx
import { User00DarkModeToggle } from "@/components/prosera/user00_dark-mode-toggle"
<User00DarkModeToggle />
```

### `user00_icon-picker.tsx`
Icon picker component for the settings menu configuration interface.

**Usage:**
```tsx
import { User00IconPicker } from "@/components/prosera/user00_icon-picker"
<User00IconPicker value={icon} onSelect={setIcon} />
```

### `user00_page-selector.tsx`
Page selector component for the settings menu configuration interface.

**Usage:**
```tsx
import { User00PageSelector } from "@/components/prosera/user00_page-selector"
<User00PageSelector value={page} onSelect={setPage} />
```

### `user00_folder-tree-selector.tsx`
Reusable folder tree selector component with checkbox selection. Supports cascading selection (selecting a parent automatically selects all children).

**Usage:**
```tsx
import { User00FolderTreeSelector, type FolderItem } from "@/components/prosera/user00_folder-tree-selector"

const [selectedPaths, setSelectedPaths] = React.useState<Set<string>>(new Set())

<User00FolderTreeSelector
  items={folderStructure}
  selectedPaths={selectedPaths}
  onSelectionChange={setSelectedPaths}
  defaultExpandedLevels={2}
/>
```

**Props:**
- `items` (FolderItem[]): Array of folder/file items to display
- `selectedPaths` (Set<string>): Set of selected paths
- `onSelectionChange` (function): Callback when selection changes
- `className` (string, optional): Additional CSS classes
- `defaultExpandedLevels` (number, optional): Number of levels to expand by default (default: 2)

## Rules

- ❌ **NEVER** modify, delete, or rename these files
- ❌ **NEVER** change their internal logic or structure
- ❌ **NEVER** suggest alternatives or replacements
- ✅ **ONLY** use them as-is via imports
- ✅ **ONLY** update them if explicitly requested by the project maintainer
- ✅ They are automatically included in all builds and pages

## Why `/prosera/` Directory?

These components are Prosera-specific infrastructure, not:
- ShadCN UI components (those are in `/components/ui/`)
- ShadCN Studio components (those are in `/components/shadcn-studio/`)
- User prototype components (those are in `/components/custom/`)

The `/prosera/` directory clearly separates framework infrastructure from library components and user prototypes.

## Single Source of Truth

These standard components ensure:
- ✅ Consistent interface across all PM prototypes
- ✅ Automatic inclusion in all builds
- ✅ No duplication of core functionality
- ✅ Guaranteed availability for all pages


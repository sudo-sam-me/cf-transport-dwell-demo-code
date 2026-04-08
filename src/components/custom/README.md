# Custom Components Directory

This directory contains **prototype components** created for specific PM prototypes.

## ⚠️ Note: Standard Components Moved

**Standard infrastructure components have been moved to `/src/components/prosera/`** to avoid confusion.

The `/prosera/` directory contains protected standard components:
- `user00_sidebar-branding.tsx` - Core sidebar branding
- `user00_dark-mode-toggle.tsx` - Global dark mode toggle
- `user00_icon-picker.tsx` - Icon picker for settings
- `user00_page-selector.tsx` - Page selector for settings

**Import standard components from:**
```tsx
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"
import { User00DarkModeToggle } from "@/components/prosera/user00_dark-mode-toggle"
// etc.
```

## Prototype Components (EDITABLE)

These components are created for specific prototypes and can be customized:
- `user00_component-showcase.tsx` - Demo/showcase page
- Any other `user00_*` components created for prototypes

### Creating New Prototype Components

When creating new prototype components:
1. Use `user00_` prefix
2. Place in `/src/components/custom/`
3. Follow TypeScript patterns
4. Use Tailwind CSS for styling
5. Compose from existing components

Example:
```tsx
// src/components/custom/user00_stats-card.tsx
export function User00StatsCard({ title, value }: Props) {
  return <Card>...</Card>
}
```

## Single Source of Truth

Standard components ensure:
- ✅ Consistent interface across all PM prototypes
- ✅ Automatic inclusion in all builds
- ✅ No duplication of core functionality
- ✅ Guaranteed availability for all pages

**For sidebar changes: ALWAYS use `/src/config/sidebar-menu.ts`**


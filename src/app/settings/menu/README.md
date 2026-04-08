# Settings Menu Page

**Location:** `/src/app/settings/menu/page.tsx`  
**Route:** `/settings/menu`

## Overview

The Settings Menu page provides a visual interface for configuring the sidebar menu structure. Product Managers can customize the sidebar without directly editing code by using this page to:
- Edit app name and branding
- Configure main menu items
- Add/remove/edit sidebar sections
- Manage menu items with icons, labels, hrefs, and badges
- Create submenus
- Upload and manage logos
- Reset to default configuration

## How It Works

### 1. **Configuration Loading**
- On page load, fetches current sidebar configuration from `/api/sidebar-config`
- Reads `src/config/sidebar-menu.ts` file
- Parses the TypeScript configuration into editable format
- Falls back to default configuration if file doesn't exist or is invalid

### 2. **Visual Editor**
- Displays current sidebar structure in an editable format
- Shows app name input field
- Displays logo upload/preview section
- Lists main menu items (top-level items without group labels)
- Shows sidebar sections with group labels
- Each menu item shows: icon, label, href/badge, and submenu items

### 3. **Menu Item Management**
- **Add Items**: Click "+" button to add new menu items or sections
- **Edit Items**: Click on any item to edit its properties
- **Delete Items**: Click trash icon to remove items
- **Reorder Items**: Use up/down arrows to change order
- **Drag & Drop**: Use grip handle to reorder items (if implemented)

### 4. **Icon Selection**
- Uses `User00IconPicker` component for icon selection
- Icons are selected from Lucide React icon library
- Icon names are stored as strings (e.g., "LayoutDashboard", "Settings")

### 5. **Page/Route Selection**
- Uses `User00PageSelector` component for selecting internal pages
- Shows available pages from the application
- Can also manually enter href for external links

### 6. **Logo Management**
- Upload logo files to `/src/assets/logo/` directory
- Logo filename is stored in configuration
- Preview shows current logo if available

### 7. **Configuration Saving**
- Generates TypeScript code for `sidebar-menu.ts`
- Saves to `/src/config/sidebar-menu.ts` via `/api/sidebar-config` POST endpoint
- Page reloads after successful save to reflect changes

### 8. **Settings Menu Protection**
- The Settings menu item is **permanently protected**
- `ensureSettings()` function ensures Settings submenu always includes:
  - Menu (this page)
  - Snapshot
  - Export
- These items cannot be removed from the Settings submenu

## Dependencies

### React/Next.js
- `react` - React hooks and components
- `next/navigation` - `useRouter` for navigation

### UI Components (ShadCN)
- `@/components/ui/input` - Text input fields
- `@/components/ui/button` - Buttons
- `@/components/ui/card` - Card containers
- `@/components/ui/dialog` - Modal dialogs
- `@/components/ui/label` - Form labels
- `@/components/ui/sidebar` - Sidebar layout components
- `@/components/ui/separator` - Visual separators
- `@/components/ui/avatar` - Avatar components
- `@/components/ui/collapsible` - Collapsible sections
- `@/components/ui/progress` - Progress indicators

### ShadCN Studio Components
- `@/components/shadcn-studio/blocks/dialog-search` - Search dialog
- `@/components/shadcn-studio/blocks/dropdown-language` - Language dropdown
- `@/components/shadcn-studio/blocks/dialog-activity` - Activity dialog
- `@/components/shadcn-studio/blocks/dropdown-notification` - Notification dropdown
- `@/components/shadcn-studio/blocks/dropdown-profile` - Profile dropdown

### Prosera Components
- `@/components/prosera/user00_sidebar-branding` - Sidebar branding component
- `@/components/prosera/user00_dark-mode-toggle` - Dark mode toggle
- `@/components/prosera/user00_icon-picker` - Icon picker component
- `@/components/prosera/user00_page-selector` - Page selector component

### Icons
- `lucide-react` - Icon library for all icons

### Configuration
- `@/config/sidebar-menu` - Sidebar menu configuration (read-only import for display)

### Utilities
- `@/lib/utils` - Utility functions (cn for className merging)

## API Endpoints

### `GET /api/sidebar-config`
- **Purpose**: Fetches current sidebar configuration
- **Response**: Returns file content of `src/config/sidebar-menu.ts`
- **Usage**: Called on page mount to load current configuration

### `POST /api/sidebar-config`
- **Purpose**: Saves sidebar configuration
- **Request Body**: `{ content: string }` - Full TypeScript file content
- **Response**: `{ success: boolean, error?: string }`
- **Usage**: Called when user clicks "Save" button

## Key Functions

### `ensureSettings(config: SidebarConfig): SidebarConfig`
- Ensures Settings menu item always exists in sidebar
- Guarantees Menu, Snapshot, and Export submenu items are present
- Called before saving to maintain Settings menu integrity

### `parseConfigFile(content: string): SidebarConfig`
- Parses TypeScript configuration file content
- Extracts app name, logo, main menu items, and sidebar sections
- Handles icon string names and converts to component references

### `generateConfigFile(config: SidebarConfig): string`
- Generates TypeScript code for `sidebar-menu.ts`
- Creates properly formatted TypeScript file with imports
- Includes all menu items, sections, and configuration

### `getDefaultConfig(): SidebarConfig`
- Returns default sidebar configuration
- Used as fallback when configuration file doesn't exist
- Used for reset functionality

## State Management

- `config` - Current sidebar configuration state
- `loading` - Loading state for initial fetch
- `saving` - Saving state during save operation
- `error` - Error message state
- `showResetDialog` - Dialog visibility for reset confirmation

## User Flow

1. User navigates to `/settings/menu`
2. Page loads and fetches current configuration
3. User edits menu items, sections, app name, or logo
4. User clicks "Save" button
5. Configuration is generated and saved to file
6. Page reloads to show updated sidebar

## Reset Functionality

- "Reset to Default" button restores default configuration
- Shows confirmation dialog before resetting
- Resets to default config defined in `getDefaultConfig()`
- Saves default config to file and reloads page

## File Structure

```
src/app/settings/menu/
├── page.tsx          (Main page component)
└── README.md        (This file)
```

## Related Files

- `/src/config/sidebar-menu.ts` - Sidebar configuration file (edited by this page)
- `/src/app/api/sidebar-config/route.ts` - API endpoint for reading/writing config
- `/src/components/prosera/user00_icon-picker.tsx` - Icon picker component
- `/src/components/prosera/user00_page-selector.tsx` - Page selector component

## Notes

- Settings menu items (Menu, Snapshot, Export) are **permanently protected** and cannot be removed
- Configuration is saved as TypeScript code, not JSON
- Page reloads after save to ensure sidebar reflects changes
- Logo files must be uploaded to `/src/assets/logo/` directory
- Icon names must match Lucide React icon names exactly


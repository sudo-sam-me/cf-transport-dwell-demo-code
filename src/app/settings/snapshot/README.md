# Settings Snapshot Page

**Location:** `/src/app/settings/snapshot/page.tsx`  
**Route:** `/settings/snapshot`

## Overview

The Settings Snapshot page provides functionality for creating snapshots of selected project files and folders. Snapshots serve as baseline copies that can be compared against the current project state to track changes over time. This is the first step in the changelog generation workflow.

## How It Works

### 1. **Snapshot Path Configuration**
- User configures where snapshots will be stored
- Path can be relative (e.g., "snapshots") or absolute
- Path is saved to `localStorage` with key `snapshot-storage-path`
- Default path: "snapshots" (created in project root)
- Path persists across sessions

### 2. **Folder Structure Loading**
- On page load, fetches project folder structure from `/api/snapshot/folders`
- Displays hierarchical tree of folders and files
- Automatically excludes common directories (node_modules, .git, etc.)
- Automatically excludes common files (.env, package-lock.json, etc.)

### 3. **Folder Selection**
- Uses `User00FolderTreeSelector` component for folder tree display
- Checkboxes allow selection of folders and files
- **Cascading Selection**: Selecting a parent folder automatically selects all children
- **Cascading Deselection**: Deselecting a parent automatically deselects all children
- Default selection: "src" folder and all its contents (if exists)

### 4. **Snapshot Creation**
- User selects folders/files to include in snapshot
- User clicks "Create Snapshot" button
- System generates date-based snapshot name: `src-snapshot-MM-DD-YYYY`
- **Pre-snapshot Cleanup**: Deletes any previous content in snapshot directory
- Copies only selected folders/files to snapshot directory
- Preserves directory structure
- Returns snapshot name and file count

### 5. **Snapshot Storage**
- Snapshots are stored locally only
- **Never exported to GitHub** (excluded from all exports)
- Snapshot directory structure:
  ```
  snapshots/
  ├── src-snapshot-12-25-2025/
  │   ├── src/
  │   ├── docs/
  │   └── package.json
  └── changes.txt (created later during changelog generation)
  ```

## Dependencies

### React/Next.js
- `react` - React hooks and components
- `next/navigation` - `useRouter` for navigation

### UI Components (ShadCN)
- `@/components/ui/input` - Text input fields
- `@/components/ui/button` - Buttons
- `@/components/ui/card` - Card containers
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
- `@/components/prosera/user00_folder-tree-selector` - Folder tree selector component (with cascading selection)

### Icons
- `lucide-react` - Icon library (ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon, ArrowLeft, Loader2, CheckCircle2, AlertCircle, FolderTree, Save)

### Configuration
- `@/config/sidebar-menu` - Sidebar menu configuration (for page layout)

### Utilities
- `@/lib/utils` - Utility functions (cn for className merging)

## API Endpoints

### `GET /api/snapshot/folders`
- **Purpose**: Retrieves project folder structure
- **Response**: 
  ```json
  {
    "success": true,
    "structure": [
      {
        "name": "src",
        "path": "src",
        "type": "directory",
        "children": [...]
      }
    ]
  }
  ```
- **Usage**: Called on page mount to load folder tree
- **Excludes**: Common directories (node_modules, .git, etc.) and files (.env, etc.)

### `POST /api/snapshot/create`
- **Purpose**: Creates a new snapshot
- **Request Body**: 
  ```json
  {
    "snapshotPath": "snapshots",
    "selectedPaths": ["src", "docs", "package.json"]
  }
  ```
- **Response**: 
  ```json
  {
    "success": true,
    "message": "Snapshot created successfully: src-snapshot-12-25-2025",
    "snapshotName": "src-snapshot-12-25-2025",
    "snapshotPath": "/path/to/snapshots/src-snapshot-12-25-2025",
    "filesCopied": 1234
  }
  ```
- **Usage**: Called when user clicks "Create Snapshot" button
- **Behavior**: 
  - Deletes previous content in snapshot directory
  - Creates date-based snapshot folder
  - Copies only selected paths
  - Preserves directory structure

## Key Functions

### `findItemByPath(items: FolderItem[], targetPath: string): FolderItem | null`
- Recursively finds a folder item by path
- Used to locate "src" folder for default selection

### `getAllChildPaths(items: FolderItem[], parentPath: string): string[]`
- Recursively collects all child paths of a parent folder
- Used for cascading selection (selecting parent selects all children)
- Used for default "src" selection with all children

### `handleSelectionChange(newSelected: Set<string>)`
- Updates selected paths state
- Called by `User00FolderTreeSelector` component when selection changes

### `handleSavePath()`
- Saves snapshot path to localStorage
- Key: `snapshot-storage-path`
- Persists across sessions

### `handleCreateSnapshot()`
- Validates that at least one path is selected
- Calls `/api/snapshot/create` endpoint
- Displays success/error messages
- Shows snapshot name and file count on success

## State Management

- `snapshotPath` - Snapshot storage path (from localStorage or default)
- `folderStructure` - Project folder structure tree
- `selectedPaths` - Set of selected folder/file paths
- `loading` - Loading state for folder structure fetch
- `creating` - Creating state during snapshot creation
- `result` - Snapshot creation result (success/error message, snapshot name, files copied)

## User Flow

1. User navigates to `/settings/snapshot`
2. Page loads snapshot path from localStorage (or uses default)
3. Page fetches folder structure from API
4. Folder tree displays with "src" selected by default (if exists)
5. User configures snapshot path (optional, saved to localStorage)
6. User selects/deselects folders and files using checkboxes
7. User clicks "Create Snapshot" button
8. System creates snapshot with date-based name
9. Success message displays with snapshot name and file count

## Cascading Selection Behavior

- **Selecting a parent folder** automatically selects all its children (recursively)
- **Deselecting a parent folder** automatically deselects all its children
- This ensures consistent snapshot creation (you can't have a parent without its children)

## Excluded Items

The following items are automatically excluded from folder listing and snapshots:

### Directories:
- `node_modules`, `.next`, `.git`, `.cursor`
- `temp-export`, `dist`, `build`
- `.vercel`, `.turbo`, `coverage`
- `.cache`, `.parcel-cache`, `.svelte-kit`
- `.output`, `.nuxt`, `.vuepress`
- `.serverless`, `.fusebox`, `.dynamodb`
- `.tern-port`, `.yarn`, `.pnp`, `.pnpm-store`

### Files:
- `.DS_Store`, `.env*` files
- `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`
- `.npmrc`, `.yarnrc`, `.gitignore`, `.gitattributes`
- `*.log`, `*.cache`

## Integration with Changelog Workflow

This page is **Step 1** of the changelog generation workflow:

1. **Create Snapshot** (this page) - Create baseline snapshot
2. **Work on Prosera** - Make changes to project
3. **Generate Changelog** (Export page) - Compare snapshot to current state
4. **Review Changelog** - Review generated changelog
5. **Export** - Use changelog during export process

## File Structure

```
src/app/settings/snapshot/
├── page.tsx          (Main page component)
└── README.md         (This file)
```

## Related Files

- `/src/components/prosera/user00_folder-tree-selector.tsx` - Folder tree selector component
- `/src/app/api/snapshot/folders/route.ts` - API endpoint for folder structure
- `/src/app/api/snapshot/create/route.ts` - API endpoint for creating snapshots
- `/src/app/api/snapshot/README.md` - API documentation

## Notes

- Snapshots are **local-only** and never exported to GitHub
- Snapshot path is stored in localStorage for persistence
- Default selection is "src" folder with all children
- Snapshot names use date format: `src-snapshot-MM-DD-YYYY`
- Previous snapshot content is deleted before creating new snapshot
- Only selected paths are copied (not entire project)
- Directory structure is preserved in snapshots


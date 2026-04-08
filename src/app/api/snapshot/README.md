# Snapshot API Endpoints

This directory contains API endpoints for managing project snapshots. Snapshots are used to create baseline copies of selected project files and folders for tracking changes over time.

## Endpoints

### `GET /api/snapshot/folders`

Retrieves the folder structure of the project root directory.

**Response:**
```json
{
  "success": true,
  "structure": [
    {
      "name": "src",
      "path": "src",
      "type": "directory",
      "children": [
        {
          "name": "app",
          "path": "src/app",
          "type": "directory",
          "children": [...]
        },
        {
          "name": "components",
          "path": "src/components",
          "type": "directory",
          "children": [...]
        }
      ]
    },
    {
      "name": "package.json",
      "path": "package.json",
      "type": "file"
    }
  ]
}
```

**Notes:**
- Automatically excludes common directories (node_modules, .git, .next, etc.)
- Automatically excludes common files (.env, package-lock.json, etc.)
- Returns a hierarchical tree structure
- Directories are sorted before files
- Maximum depth is 5 levels by default

---

### `POST /api/snapshot/create`

Creates a new snapshot with the selected folders and files.

**Request Body:**
```json
{
  "snapshotPath": "snapshots",
  "selectedPaths": ["src", "docs", "package.json"]
}
```

**Parameters:**
- `snapshotPath` (string, required): Directory path where snapshots will be stored. Can be relative (e.g., "snapshots") or absolute (e.g., "/Users/name/snapshots" or "C:\\snapshots")
- `selectedPaths` (string[], required): Array of folder and file paths to include in the snapshot. Paths should be relative to project root (e.g., "src", "docs", "package.json")

**Response:**
```json
{
  "success": true,
  "message": "Snapshot created successfully: src-snapshot-12-25-2025",
  "snapshotName": "src-snapshot-12-25-2025",
  "snapshotPath": "/path/to/project/snapshots/src-snapshot-12-25-2025",
  "filesCopied": 1234
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Snapshot path and selected paths are required"
}
```

**Notes:**
- Snapshot name is automatically generated with date format: `src-snapshot-MM-DD-YYYY`
- Previous content in the snapshot directory is deleted before creating new snapshot
- Only selected paths are copied to the snapshot
- Directory structure is preserved
- Common directories and files are automatically excluded (same as folder listing)
- Supports both relative and absolute paths for snapshot storage

**Example Usage:**
```typescript
const response = await fetch("/api/snapshot/create", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    snapshotPath: "snapshots",
    selectedPaths: ["src", "docs", "package.json", "tsconfig.json"]
  })
})

const data = await response.json()
if (data.success) {
  console.log(`Snapshot created: ${data.snapshotName}`)
  console.log(`Files copied: ${data.filesCopied}`)
}
```

---

## Excluded Items

The following items are automatically excluded from snapshots:

### Directories:
- `node_modules`
- `.next`, `.git`, `.cursor`
- `temp-export`
- `dist`, `build`
- `.vercel`, `.turbo`
- `coverage`, `.nyc_output`
- `.cache`, `.parcel-cache`
- `.svelte-kit`, `.output`
- `.nuxt`, `.vuepress`
- `.serverless`, `.fusebox`
- `.dynamodb`, `.tern-port`
- `.yarn`, `.pnp`, `.pnpm-store`

### Files:
- `.DS_Store`
- `.env*` files (all variants)
- `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`
- `.npmrc`, `.yarnrc`
- `.gitignore`, `.gitattributes`
- `*.log`, `*.cache`

---

## Integration with Export System

Snapshots are used by the export system to generate changelogs:
1. Create a snapshot before making changes
2. Make changes to the project
3. Generate changelog by comparing snapshot to current state
4. Use changelog during export process

**Important:** The `snapshots/` directory and all its contents are **NEVER** exported to GitHub. They remain local-only.

---

## File Structure

```
src/app/api/snapshot/
├── README.md           (this file)
├── folders/
│   └── route.ts        (GET endpoint for folder structure)
└── create/
    └── route.ts        (POST endpoint for creating snapshots)
```


# Export System

This folder contains all export-related functionality for the Prosera Component Library.

## Structure

```
src/lib/export/
├── config/
│   ├── sidebar-menu-with-export.ts      # Sidebar config WITH Export submenu (for full exports)
│   └── sidebar-menu-without-export.ts  # Sidebar config WITHOUT Export submenu (for clean exports)
└── README.md                            # This file
```

## Related Files

The export system also includes files that must remain in their Next.js-required locations:

- **API Route**: `src/app/api/github-export/route.ts` - Main export API endpoint
- **Export Page**: `src/app/settings/export/page.tsx` - Export UI page
- **Documentation**: `docs/export/EXPORT-PROCESS.md` - Export process documentation

## Configuration Files

### `config/sidebar-menu-with-export.ts`
Template sidebar configuration that includes the Export submenu. Used during **full exports** where all administrative features are included.

### `config/sidebar-menu-without-export.ts`
Template sidebar configuration that does NOT include the Export submenu. Used during **clean exports** where export functionality is removed for end-user distribution.

## How It Works

1. When exporting, the system copies the appropriate config file to `src/config/sidebar-menu.ts`
2. Full exports use `sidebar-menu-with-export.ts` (includes Export menu)
3. Clean exports use `sidebar-menu-without-export.ts` (removes Export menu)
4. The exported repository uses the copied config file

## Notes

- These config files are templates and are not used directly by the application
- The active sidebar config is always `src/config/sidebar-menu.ts`
- During export, one of these templates is copied to replace the active config









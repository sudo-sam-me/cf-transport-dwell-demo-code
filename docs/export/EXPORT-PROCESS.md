# Export Process Documentation

## Overview

The Prosera Component Library includes a built-in export system that allows you to push your codebase to GitHub repositories. The system supports two export types:

- **Full Export**: Includes all features, including the Export submenu and functionality
- **Clean Export**: Removes export functionality for end-user distribution

## How the Export Process Works

### Step 1: User Setup (One-Time)

1. Navigate to **Settings > Integrations** (`/settings/llm`) page
2. Enter your **GitHub Personal Access Token**
   - Automatically saved to localStorage
   - Token is persisted for future exports
   - Create a token at [GitHub Settings](https://github.com/settings/tokens)
   - Required scope: `repo` (Full control of private repositories)
3. Enter **Full Repository URL** (e.g., `https://github.com/username/full-repo`)
   - Used for full exports
   - Automatically saved
4. Enter **Clean Repository URL** (e.g., `https://github.com/username/clean-repo`)
   - Used for clean exports
   - Automatically saved
5. (Optional) Enter **OpenAI API Key**
   - Automatically saved
   - Used for AI-enhanced changelog generation
   - Get your key at [OpenAI Platform](https://platform.openai.com/api-keys)

**Note:** All export settings are now centralized in the Integrations page for better organization.

### Step 2: User Initiates Export

Click either:
- **"Export Full Repository"** button → Exports with Export submenu included
- **"Export Clean Repository"** button → Exports without Export submenu

### Step 3: Server-Side Export Process

#### A. Create Temporary Directory
- Creates `temp-export/export-{timestamp}/` directory
- This is where the export is assembled before pushing to GitHub

#### B. Prepare Sidebar Menu File

**For Full Export:**
- Reads `src/config/sidebar-menu-with-export.ts` template file
- Copies it to `temp-export/.../src/config/sidebar-menu.ts`
- Result: Export submenu is included in the exported code

**For Clean Export:**
- Reads `src/config/sidebar-menu-without-export.ts` template file
- Copies it to `temp-export/.../src/config/sidebar-menu.ts`
- Result: Only Menu submenu (no Export option)

#### C. Copy Repository Files

The system scans the source directory and copies files with the following rules:

**Always Excluded (System Defaults):**
- `node_modules/` - Dependencies (users will run `npm install`)
- `.next/`, `dist/`, `build/` - Build artifacts
- `.git/` - Git history
- `.cursor/` - IDE files
- `temp-export/` - Temporary export directories
- `snapshots/` - Snapshot directory (local-only, never exported)
- `.prosera-export-tracking/` - Export tracking directory
- `.env*` files - Environment variables with secrets
- `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml` - Lock files (regenerated)
- `*.log`, `*.cache` - Log and cache files
- Template files: `-with-export.ts`, `-without-export.ts` (only final `sidebar-menu.ts` included)

**User-Defined Exclusions:**
- Configured in `/settings/export` page
- Supports exact file paths, folder paths, and glob patterns
- Common defaults: `next.config.ts`, `eslint.config.mjs`, `tsconfig.json`, `postcss.config.mjs`, `next-env.d.ts`, etc.
- Saved to localStorage and applied to all exports
- Examples:
  - Exact file: `next.config.ts`
  - Folder: `config/`
  - Glob pattern: `*.config.mjs`, `**/test/**`

**Additional Exclusions for Clean Export:**
- `/settings/export` page directory
- `/api/github-export` API route directory
- `/docs/export/` documentation folder (this file)

**Always Included:**
- Source code (`src/`)
- Configuration files (`package.json`, `tsconfig.json`, etc.)
- Documentation files (README.md, PROSERA-COMPONENTS.md, etc.)
- Public assets

The system tracks:
- Files added
- Files modified
- Files removed

#### D. Verification (Clean Export Only)

Before proceeding, the system verifies the clean export has no broken references:

**Checks Performed:**
- Scans for references to `/settings/export` (should not exist)
- Checks for imports from `settings/export` (should not exist)
- Verifies no references to `github-export` API routes

**If Errors Found:**
- Export is stopped
- Error list is returned to user
- Temp directory is cleaned up
- User must fix issues before retrying

**If Verification Passes:**
- Export continues to next step

#### E. Generate Changelog (Hybrid Approach)

The export system uses a **hybrid changelog methodology** that ensures consistency with manual changelog generation:

**Step 1: Check for Pre-Generated Changelog**
- Checks if a changelog was already generated on the Changelog page (`/settings/changelog`)
- If found and current (matches latest snapshot date), uses the pre-generated changelog
- If found but outdated, proceeds to auto-generation (see Step 2)
- If not found, proceeds to auto-generation (see Step 2)

**Step 2: Auto-Generate Changelog (if needed)**
- Finds the latest snapshot in the `snapshots/` directory
- Generates diff between snapshot and current codebase
- Uses the same AI analysis process as manual changelog generation:
  - Analyzes diff for breaking changes (MAJOR version)
  - Identifies new features (MINOR version)
  - Detects bug fixes (PATCH version)
  - Generates semantic version number (e.g., `1.2.3`)
- Uses the same "Keep a Changelog" format as manual generation
- Applies AI enhancement if OpenAI key is provided

**Step 3: Add Export Note**
- Adds minimal export metadata note at the bottom:
  - "Exported to GitHub on [date]"
  - Export type (Full/Clean)
- Keeps export metadata minimal to maintain focus on code changes

**Result:**
- `CHANGELOG.md` file written to temp directory
- Uses same format/structure whether pre-generated or auto-generated
- Included in the exported repository
- Consistent with manual changelog generation methodology

#### F. Initialize Git and Commit

1. Runs `git init` in temp directory
2. Sets git user name: "Prosera Export"
3. Sets git user email: "export@prosera.com"
4. Runs `git add .` (adds all files)
5. Commits with message: "Export: {timestamp}"
6. Adds `CHANGELOG.md` separately
7. Commits changelog: "Add changelog"

#### G. Push to GitHub

1. Extracts owner and repository name from URL
2. Creates authenticated remote URL: `https://{token}@github.com/{owner}/{repo}.git`
   - **Important**: Token is used ONLY for authentication
   - Token is NEVER written to any files in the repository
3. Adds remote (or updates if already exists)
4. Sets branch to `main`
5. Force pushes: `git push -u origin main --force`
6. Code is now on GitHub

#### H. Cleanup

- Deletes temp directory
- Returns success message and changelog to user

### Step 4: User Sees Result

**On Success:**
- Green success message displayed
- Changelog shown (expandable details section)
- Repository is updated on GitHub
- User can view the changelog inline or on GitHub

**On Failure:**
- Red error message displayed
- Error details shown
- Verification errors listed (if applicable)
- User can retry after fixing issues

## Security Features

### Token Security
- **GitHub Token**: Used only for git authentication during push
- **OpenAI Key**: Used only for API calls to enhance changelog
- **Never Written**: Both tokens are NEVER written to any exported files
- **Local Storage**: Tokens stored only in browser's localStorage
- **No Exposure**: Tokens never appear in repository code or commits

### File Exclusions
- All `.env*` files excluded (environment variables)
- All build artifacts excluded
- All dependency directories excluded
- Only source code and necessary config files exported

## Export Types Explained

### Full Export
- **Includes**: Everything, including Export submenu and functionality
- **Use Case**: Internal use, development, or when export features are needed
- **Repository**: Pushes to Full Repository URL
- **Sidebar Menu**: Uses `sidebar-menu-with-export.ts` template

### Clean Export
- **Excludes**: Export submenu, `/settings/export` page, export API routes, export documentation
- **Use Case**: Distribution to end users who shouldn't see export functionality
- **Repository**: Pushes to Clean Repository URL
- **Sidebar Menu**: Uses `sidebar-menu-without-export.ts` template
- **Verification**: Automatically checks for broken references before export

## File Swapping Mechanism

The export system uses a two-file approach for the sidebar menu:

1. **Template Files** (not exported):
   - `sidebar-menu-with-export.ts` - Includes Export submenu
   - `sidebar-menu-without-export.ts` - Only Menu submenu

2. **Active File** (exported):
   - `sidebar-menu.ts` - The file the app actually uses
   - During export, appropriate template is copied to this filename

3. **How It Works**:
   - App always imports from `sidebar-menu.ts`
   - Export process swaps in the correct template version
   - End users get the appropriate version based on export type

## Troubleshooting

### Export Fails with "Verification Failed"
- Check that no code references `/settings/export` or export API routes
- Ensure all export-related imports are removed
- Review the error list for specific file locations

### Export Fails with "Git Operation Failed"
- Verify GitHub token has `repo` scope
- Check that repository URL is correct
- Ensure repository exists and token has write access
- Check network connectivity

### Export Fails with "OpenAI API Error"
- Verify OpenAI API key is correct
- Check API key has sufficient credits
- System will fall back to base changelog if AI fails

### Token Not Saving
- Check browser allows localStorage
- Try clearing and re-entering token
- Use "Clear" button to remove and re-add

## Changelog Workflow Best Practices

1. **Create Snapshots Regularly**: Create snapshots before major development cycles
2. **Generate Changelogs Before Export**: Use the Changelog page to review changes before exporting
3. **Review Version Numbers**: Verify semantic versioning (MAJOR.MINOR.PATCH) matches your changes
4. **Check Changelog Freshness**: Export will use pre-generated changelog if current, or auto-generate if needed
5. **Consistent Format**: Both manual and automatic changelogs use the same format for consistency

## Export Best Practices

1. **Test Clean Export Locally First**: Verify it works before distributing
2. **Keep Templates Updated**: When modifying sidebar menu, update both template files
3. **Regular Exports**: Export regularly to keep repositories in sync
4. **Review Changelogs**: Check generated changelogs for accuracy
5. **Secure Tokens**: Never share or commit tokens to repositories
6. **Configure Exclusions**: Set up export exclusions for project-specific files (config files, etc.)

## Technical Details

- **Export Method**: Git commands with GitHub API authentication
- **Changelog Format**: Markdown with structured sections
- **AI Model**: GPT-4o-mini (cost-effective, high quality)
- **Verification**: Static code analysis for broken references
- **File Filtering**: Recursive directory scanning with exclusion rules

---

*This documentation is included only in full exports. Clean exports do not include export functionality or this documentation.*


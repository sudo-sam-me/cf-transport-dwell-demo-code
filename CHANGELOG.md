## [4.0.1] - 2026-01-30

### Added
- Introduced new configuration files for enhanced project setup, including:
  - `.env` for environment variables management
  - `eslint.config.mjs` for code linting configuration
  - `next.config.ts` for Next.js application configuration
  - `postcss.config.mjs` for PostCSS processing setup
  - `tsconfig.json` for TypeScript configuration
- Added a `CHANGELOG.md` to document project updates and changes moving forward.
- Included `next-env.d.ts` to improve TypeScript support with Next.js.
- Created `package-lock.json` to maintain consistent dependency versions across installations.

### Changed
- No existing functionality changes were made in this release.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features were removed in this release.

### Fixed
- No bug fixes were implemented in this release.

### Security
- No security fixes were addressed in this release.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [4.0.1] - 2026-01-30

### Added
- Introduced new configuration files for enhanced project setup, including:
  - `.env` for environment variables management
  - `eslint.config.mjs` for code linting configuration
  - `next.config.ts` for Next.js application configuration
  - `postcss.config.mjs` for PostCSS processing setup
  - `tsconfig.json` for TypeScript configuration
- Added a `CHANGELOG.md` to document project updates and changes moving forward.
- Included `next-env.d.ts` to improve TypeScript support with Next.js.
- Created `package-lock.json` to maintain consistent dependency versions across installations.

### Changed
- No existing functionality changes were made in this release.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features were removed in this release.

### Fixed
- No bug fixes were implemented in this release.

### Security
- No security fixes were addressed in this release.

---

## [4.0.0] - 2026-01-29

### Added
- Introduced new configuration files to support the project setup, including:
  - `.env` for environment variable management
  - `eslint.config.mjs` for JavaScript code linting configuration
  - `next-env.d.ts` for TypeScript definitions in Next.js
  - `next.config.ts` for Next.js configuration settings
  - `postcss.config.mjs` for PostCSS configuration
  - `tsconfig.json` for TypeScript compiler options
  - `package-lock.json` to lock the dependency versions for consistent builds

### Changed
- No significant changes to existing functionality were made in this release.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features have been removed in this release.

### Fixed
- No bug fixes were included in this release.

### Security
- No security fixes were implemented in this release.

# Changelog

## [3.0.0] - 2026-01-08

### Added
- Initial project setup with essential configuration files:
  - `.env`
  - `eslint.config.mjs`
  - `postcss.config.mjs`
  - `tsconfig.json`
- Next.js specific configuration file `next.config.ts` for managing application settings and features.
- TypeScript environment declaration file `next-env.d.ts` for type definitions in a Next.js application.
- Package management file `package-lock.json` to lock dependencies and ensure consistent installations.
- SVG assets added to the `public` directory, including:
  - `file.svg`
  - `globe.svg`
  - `next.svg`
  - `vercel.svg`
  - `window.svg`

### Changed
- No changes to existing functionality were made in this release.

### Deprecated
- No features have been marked for deprecation in this release.

### Removed
- No features have been removed in this release.

### Fixed
- No bug fixes were included in this release.

### Security
- No security fixes were implemented in this release.

# Changelog

## [3.0.0] - 2026-01-08

### Added
- Initial project setup with essential configuration files:
  - `.env`
  - `eslint.config.mjs`
  - `postcss.config.mjs`
  - `tsconfig.json`
- Next.js specific configuration file `next.config.ts` for managing application settings and features.
- TypeScript environment declaration file `next-env.d.ts` for type definitions in a Next.js application.
- Package management file `package-lock.json` to lock dependencies and ensure consistent installations.
- SVG assets added to the `public` directory, including:
  - `file.svg`
  - `globe.svg`
  - `next.svg`
  - `vercel.svg`
  - `window.svg`

### Changed
- No changes to existing functionality were made in this release.

### Deprecated
- No features have been marked for deprecation in this release.

### Removed
- No features have been removed in this release.

### Fixed
- No bug fixes were included in this release.

### Security
- No security fixes were implemented in this release.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-01-07

### Added
- Introduced a new configuration system with the addition of `.env`, `eslint.config.mjs`, `next.config.ts`, and `postcss.config.mjs` for improved project setup and customization.
- Added `src/app/api/layout/read/route.ts` and `src/app/api/layout/write/route.ts` for enhanced API functionality.
- Included new components in `src/components/prosera/`, such as `placeholder.tsx` and `resize-handle.tsx`, to improve user interface and usability.
- Expanded the layout utilities with new files in `src/lib/`, including `error-utils.ts`, `layout-generator.ts`, `layout-io.ts`, and `layout-schema.ts`, enhancing layout management capabilities.
- Added TypeScript definitions with `next-env.d.ts` and `tsconfig.json` to ensure better type safety and developer experience.
- New SVG assets in the `public/` directory, including `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, and `window.svg`, for visual improvements in the application.
- Introduced enhanced error handling throughout the application with the addition of the `getErrorMessage` utility for better error reporting.

### Changed
- Updated the structure of the file organization, consolidating layout-related files to improve maintainability and clarity.
- Refactored the `findPages` function to improve readability and maintainability, including logic changes for skipping non-page directories.
- Adjusted existing layout hooks and utilities to accommodate new features and enhance performance.
- Updated the `GenerateChangelogRequest` interface to ensure consistency in properties and types.
- Enhanced the `callOpenAI` function to properly handle API requests and responses with structured error handling.
- Improved directory scanning logic in various API routes for better file management and snapshot handling.
- Adjusted the sidebar configuration to reflect the application renaming from "File Manager" to "Prosera".

### Deprecated
- Marked several test-related files in `src/app/` as deprecated, including `test-generator.tsDNU`, `test-layout-hook.tsxDNU`, `test-layout-io.tsDNU`, `test-layout.tsDNU`, and `test-resize.tsxDNU`, indicating they will be removed in future releases.

### Removed
- Removed outdated layout files and components in `src/app/`, which were not in line with the new architecture, including `test-layout.tsDNU` and `test-split.tsxDNU`.
- Removed unnecessary error logging in several components to streamline the error handling process.

### Fixed
- Resolved various minor bugs related to layout rendering and API responses, improving overall stability.
- Fixed issues with reading and processing changelog files to ensure accurate versioning and date parsing.
- Resolved problems with directory checking that previously could lead to unexpected errors if directories were not found.
- Improved the handling of API response errors to provide clearer messages to users.

### Security
- No security fixes were implemented in this release.

---

## [1.4.0] - 2025-12-25

### Added
- Introduced new configuration files for enhanced development setup:
  - `.env` for environment variables management
  - `eslint.config.mjs` for ESLint configuration to enforce coding standards
  - `postcss.config.mjs` for PostCSS configuration to support CSS processing
  - `next.config.ts` for streamlined Next.js application settings
  - `tsconfig.json` for improved TypeScript support
- Added essential project files:
  - `package.json` and `package-lock.json` for dependency management
  - Dummy placeholder file for initial setup
- Included new SVG assets in the `public` directory: 
  - `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, and `window.svg`
- Introduced state variables `showOpenaiKey` and `showClaudeKey` to manage the visibility of API keys in the settings interface.
  
### Changed
- Updated `package.json` with new dependencies and scripts for easier project management.
- Adjusted the structure of the components directory to better organize UI components and utilities.
- Enhanced the settings page to include options for managing API key visibility.
- Modified the integration page to improve state management for repository URL handling.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features have been removed in this release.

### Fixed
- No bug fixes addressed in this release.

### Security
- No security fixes included in this release.

# Changelog

## [1.3.0] - 2025-12-25

### Added
- Introduced a new `.env` file for environment variable management.
- Added a dummy placeholder file for testing purposes.
- Included ESLint configuration file (`eslint.config.mjs`) to enforce coding standards.
- Created TypeScript environment declaration file (`next-env.d.ts`) for better type support.
- Implemented new Next.js configuration file (`next.config.ts`) to streamline application settings.
- Generated `package-lock.json` to ensure consistent installs across environments.
- Updated `package.json` with new dependencies and scripts for easier project management.
- Added PostCSS configuration file (`postcss.config.mjs`) to support CSS processing.
- Included new SVG files in the `public` directory: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, and `window.svg` for enhanced graphical assets.
- Created a TypeScript configuration file (`tsconfig.json`) for improved TypeScript support.
- Introduced state variables `showOpenaiKey` and `showClaudeKey` to manage the visibility of API keys in the settings interface.

### Changed
- Refactored state management for repository URL handling to improve clarity and maintainability.
- Updated the logic in the `useEffect` hook to better handle the export functionality check, ensuring that the application correctly identifies the availability of the GitHub export API.
- Improved error handling in the API export check to ensure that the application gracefully handles scenarios where the export functionality is not available.
- No user-facing changes to existing functionality were made in this release.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features have been removed in this release.

### Fixed
- No bug fixes were included in this release.

### Security
- No security fixes were included in this release.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.2.0] - 2025-12-25

### Added
- Introduced essential configuration files including `.env`, `.gitignore`, `tsconfig.json`, and `package-lock.json` to improve project setup and management.
- Added ESLint configuration with `eslint.config.mjs` for enhanced code quality checks.
- Implemented PostCSS configuration via `postcss.config.mjs` for better CSS processing.
- Introduced new public assets: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, and `window.svg` for improved UI components.
- Created API routes for favicon uploads (`src/app/api/favicon-upload/route.ts`) and fetching the latest snapshot (`src/app/api/snapshot/latest/route.ts`).
- Developed a new settings page for LLM configurations located at `src/app/settings/llm/page.tsx`.
- Included a `CHANGELOG.md` file to document future changes and updates.
- Introduced `openaiModel` as an optional parameter in the `callOpenAI` function for enhanced model selection.
- Enhanced the changelog reading functionality to parse the last changelog entry date and validate the format for better user experience.

### Changed
- Refactored the `callOpenAI` function to more clearly define parameters, including `model` and `maxTokens` with default values, improving the function's usability.
- Updated the changelog reading logic to ensure correct parsing and return of the most recent changelog entry date.
- Enhanced error handling in the changelog reading process to give clearer feedback when the changelog file is not found.

### Deprecated
- No features have been deprecated in this release.

### Removed
- No features have been removed in this release.

### Fixed
- Corrected the logic in the changelog reading functionality to ensure that it gracefully handles the absence of the changelog file without crashing the application.
- Fixed minor issues in the `FolderTreeSelector` component's types and structure to enhance type safety.

### Security
- No security fixes were addressed in this release.

---

## [1.1.0] - 2025-12-25

### Added
- Introduced new configuration files:
  - `eslint.config.mjs` and `postcss.config.mjs` to improve code quality and styling.
  - `.env` file for easier environment variable management.
  - `tsconfig.json` for TypeScript configuration support.
  - `next-env.d.ts` for TypeScript support in Next.js applications.
- Included a comprehensive changelog file (`CHANGELOG.md`) for tracking project updates.
- Implemented new baseline tracking files in the `.prosera-export-tracking` directory to enhance data export functionalities.
- Introduced new public SVG assets: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` for application use.
- Created a settings page component at `src/app/settings/llm/page.tsx` for user configuration of language model settings.
- Added the ability to specify an optional OpenAI model when calling the OpenAI API.
- Added structured version details including counts for breaking changes, features, and fixes in the changelog analysis functionality.
- Committed a dummy file for testing and development purposes.

### Changed
- Updated the project structure to improve organization and maintainability by introducing directories for configuration and export tracking.
- Updated the OpenAI API call to use a dynamic model parameter instead of a hardcoded value.
- Enhanced the changelog generation process to provide more detailed insights into breaking changes, features, and fixes counted from the diff analysis.
- Refactored the sidebar menu structure to clearly categorize settings related to LLM (Large Language Models) and improve navigation.
- Adjusted the storage key used for OpenAI API key retrieval to prefer a centralized LLM settings key.

### Deprecated
- No features were deprecated in this release.

### Removed
- No features were removed in this release.

### Fixed
- Improved error handling for API responses from OpenAI to provide clearer messages when errors occur.
- No specific bug fixes were reported in other areas of this release.

### Security
- No security fixes were included in this release.

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2025-12-25

### Added
- Environment configuration file `.env` for application settings.
- New tracking functionalities with files in the `.prosera-export-tracking` directory:
  - `baseline-snapshot.json`
  - `last-export-cache.json`
  - `last-export-snapshot.json`
  - `state.json`
- Initial project structure with placeholder `dummy` file.
- ESLint configuration file `eslint.config.mjs` to enforce code quality.
- Type declaration file `next-env.d.ts` for Next.js environment support.
- Next.js configuration file `next.config.ts` for application-specific settings.
- Project dependency lock file `package-lock.json`.
- PostCSS configuration file `postcss.config.mjs` for style processing.
- SVG assets added to the `public` directory:
  - `file.svg`
  - `globe.svg`
  - `next.svg`
  - `vercel.svg`
  - `window.svg`
- New API routes for changelog management:
  - `src/app/api/changelog/generate/route.ts`
  - `src/app/api/changelog/generate-diff/route.ts`
  - `src/app/api/changelog/read-changelog/route.ts`
  - `src/app/api/changelog/read-diff/route.ts`
  - `src/app/api/changelog/save/route.ts`
  - `src/app/api/changelog/split-diff/route.ts`
  - `src/app/api/changelog/version/route.ts`
- README files for API documentation in `src/app/api/snapshot/README.md` and changelog management.
- Changelog page in settings at `src/app/settings/changelog/page.tsx`.
- Menu README file in settings at `src/app/settings/menu/README.md`.
- Snapshot README file in settings at `src/app/settings/snapshot/README.md`.
- User folder tree selector component created at `src/components/prosera/user00_folder-tree-selector.tsx`.
- TypeScript configuration file `tsconfig.json` for project type safety.
- Introduced the "Changelog" option in the Settings sidebar configuration.
- Added the `/settings/changelog` page component for viewing changelogs.

### Changed
- Reorganized sidebar menu to ensure end users only see the Menu and Snapshot settings options, removing access to export and changelog functionality.
- Updated sidebar menu configuration to include the "Changelog" option alongside existing functionalities.

### Deprecated
- No features are deprecated in this release.

### Removed
- Removed the "Export" option from the Settings sidebar menu.
- Eliminated the `/settings/export` page component and all related UI for repository export.
- Stripped all code related to repository export functionality and GitHub export API endpoints.
- Removed changelog generation API endpoints and all related functionality.

### Fixed
- No bug fixes have been included in this release.

### Security
- No security fixes have been made in this release.
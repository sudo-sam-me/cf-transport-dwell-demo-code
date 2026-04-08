import { NextResponse } from "next/server"
import { readFile, writeFile, readdir, stat } from "fs/promises"
import { join } from "path"
import { getErrorMessage } from "@/lib/error-utils"

const OUTPUT_FILE = join(process.cwd(), "README.md")
const PACKAGE_JSON = join(process.cwd(), "package.json")

async function scanProjectStructure(): Promise<{
  components: { ui: number; shadcn: number; custom: number }
  pages: string[]
}> {
  const components = { ui: 0, shadcn: 0, custom: 0 }
  const pages: string[] = []

  // Scan components
  const componentsDir = join(process.cwd(), "src", "components")
  
  try {
    // UI components
    const uiDir = join(componentsDir, "ui")
    const uiFiles = await readdir(uiDir)
    components.ui = uiFiles.filter(f => f.endsWith(".tsx") || f.endsWith(".ts")).length
  } catch {
    // Ignore
  }

  try {
    // ShadCN Studio components
    const shadcnDir = join(componentsDir, "shadcn-studio")
    const categories = await readdir(shadcnDir)
    for (const category of categories) {
      const categoryPath = join(shadcnDir, category)
      const statInfo = await stat(categoryPath)
      if (statInfo.isDirectory()) {
        const files = await readdir(categoryPath)
        components.shadcn += files.filter(f => f.endsWith(".tsx") || f.endsWith(".ts")).length
      }
    }
  } catch {
    // Ignore
  }

  try {
    // Custom components
    const customDir = join(componentsDir, "custom")
    const customFiles = await readdir(customDir)
    components.custom = customFiles.filter(f => f.endsWith(".tsx") || f.endsWith(".ts")).length
  } catch {
    // Ignore
  }

  // Scan pages
  const appDir = join(process.cwd(), "src", "app")
  async function scanPages(dir: string, basePath: string = "") {
    try {
    const entries = await readdir(dir, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = join(dir, entry.name)
        if (entry.isDirectory() && entry.name !== "api") {
          await scanPages(fullPath, basePath ? `${basePath}/${entry.name}` : entry.name)
        } else if (entry.isFile() && entry.name === "page.tsx") {
          const routePath = basePath ? `/${basePath}` : "/"
          if (routePath !== "/settings/export/generate-components-docs" && routePath !== "/settings/menu" && routePath !== "/settings/export") {
            pages.push(routePath)
          }
        }
      }
    } catch {
      // Ignore
    }
  }
  
  await scanPages(appDir)

  return { components, pages }
}

async function generateReadme(): Promise<string> {
  const { components, pages } = await scanProjectStructure()
  const totalComponents = components.ui + components.shadcn + components.custom
  const pageCount = pages.length

  // Try to read package.json for project name
  let projectName = "prosera-library-test"
  try {
    const pkgContent = await readFile(PACKAGE_JSON, "utf-8")
    const pkg = JSON.parse(pkgContent)
    projectName = pkg.name || projectName
  } catch {
    // Use default
  }

  return `# Prosera Component Library

A Next.js-based component library and prototyping framework designed to enable non-technical Product Managers to build UI prototypes using natural language with AI assistance (Cursor AI).

## 🎯 Overview

This project provides a complete application shell with a fixed frame (sidebar, header, footer) and flexible content area, allowing PMs to quickly prototype interfaces without deep technical knowledge. The framework includes ${totalComponents}+ pre-built components from ShadCN UI and ShadCN Studio, plus tools for managing sidebar configuration and generating component documentation.

## ✨ Key Features

- **Fixed Frame Architecture**: Protected sidebar, header, and footer structure that remains consistent
- **Flexible Content Area**: Build prototypes in the main content area without touching the frame
- **Sidebar Configuration**: Visual editor for customizing sidebar menus, icons, and links
- **Component Documentation Generator**: Automatically scan and regenerate component documentation
- **${totalComponents}+ Pre-built Components**: Ready-to-use UI components from ShadCN UI and ShadCN Studio
- **${pageCount}+ Routes**: Auto-discovered page routes available for linking and docs
- **AI-Assisted Development**: Optimized for use with Cursor AI for natural language prototyping
- **TypeScript**: Full type safety throughout the codebase
- **Tailwind CSS**: Utility-first styling with design tokens

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Cursor IDE (recommended for AI-assisted development)

### Installation

1. Clone the repository:
\`\`\`bash
git clone <repository-url>
cd ${projectName}
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## 📁 Project Structure

\`\`\`
${projectName}/
├── src/
│   ├── app/                    # Next.js app directory
│   │   ├── api/               # API routes
│   │   │   ├── sidebar-config/        # Sidebar config management
│   │   │   ├── generate-components-docs/  # Component docs generator
│   │   │   ├── generate-readme/       # README generator
│   │   │   └── available-pages/       # Page discovery
│   │   ├── settings/          # Settings pages
│   │   │   └── export/       # Export settings
│   │   │       └── generate-components-docs/  # Docs generator UI
│   │   └── page.tsx           # Main application page
│   ├── components/
│   │   ├── ui/                # ShadCN UI components (${components.ui} components)
│   │   ├── shadcn-studio/     # ShadCN Studio components (${components.shadcn} components)
│   │   │   ├── blocks/        # Block components
│   │   │   ├── button-group/  # Button groups
│   │   │   ├── data-table/    # Data tables
│   │   │   └── date-picker/   # Date pickers
│   │   └── custom/            # Custom user components (${components.custom} components, user00_*)
│   ├── config/
│   │   └── sidebar-menu.ts    # Sidebar configuration
│   ├── lib/
│   │   └── utils.ts           # Utility functions
│   └── hooks/                 # React hooks
├── PROSERA-COMPONENTS.md      # Component reference guide
├── PM-QUICKSTART.md           # Quick start guide for PMs
└── .cursorrules               # Cursor AI rules
\`\`\`

## 🏗️ Architecture

### Frame + Fill Pattern

The project uses a **fixed frame with flexible content** architecture:

- **FRAME (PROTECTED)**: Sidebar structure, header/top menu, footer structure
- **CONFIG (EDITABLE)**: Sidebar menu data in \`/src/config/sidebar-menu.ts\`
- **FILL (YOUR WORKSPACE)**: Main content area in \`src/app/page.tsx\`

### Sacred Rules

1. **NEVER** modify the sidebar/header/footer structure in \`page.tsx\`
2. **ALWAYS** edit sidebar menus through \`/src/config/sidebar-menu.ts\`
3. **ONLY** work in the main content area for prototype building
4. Custom prototype components must be prefixed with \`user00_\` and placed in \`/src/components/custom/\`
5. Standard Prosera infrastructure components are in \`/src/components/prosera/\` (protected, do not modify)

## 📚 Available Components

### Standard ShadCN UI Components
Located in \`/src/components/ui/\` (${components.ui} components):
- Avatar, Badge, Button, Calendar, Card, Checkbox, Collapsible
- Dialog, Dropdown Menu, Input, Label, Pagination, Popover
- Progress, Select, Separator, Sheet, Sidebar, Skeleton
- Sonner (Toast), Switch, Table, Tooltip

### ShadCN Studio Components
Located in \`/src/components/shadcn-studio/\` (${components.shadcn} components):

**Charts:**
- \`typeline-chart.tsx\` - Simple timeline chart
- \`typeline-chart-custom-label.tsx\` - Timeline with custom labels
- \`typebar-chart.tsx\` - Simple bar chart
- \`typebar-chart-multiple.tsx\` - Multi-series bar chart

**Data Tables:**
- \`data-table-03.tsx\`, \`data-table-04.tsx\`, \`data-table-05.tsx\`
- \`data-table-11.tsx\` - Advanced with sorting/filtering
- \`data-table-12.tsx\` - Advanced variant

**Other:**
- \`button-group-07.tsx\`, \`button-group-12.tsx\` - Button groups
- \`date-picker-02.tsx\` - Range date picker
- Various dialog and dropdown components

See \`PROSERA-COMPONENTS.md\` for complete component reference with usage examples.

## 🛠️ Key Features

### 1. Sidebar Configuration (\`/settings/menu\`)

Visual editor for customizing the sidebar menu:
- Add/remove/reorder menu items
- Change labels, icons, and links
- Configure submenus and badges
- Icon picker with Lucide React icons
- Page selector for linking to available routes
- Live preview of changes
- Changes persist to \`src/config/sidebar-menu.ts\`

### 2. Component Documentation Generator (\`/settings/export/generate-components-docs\`)

Automatically scan and regenerate \`PROSERA-COMPONENTS.md\`:
- Discovers all components in the project
- Extracts component information and descriptions
- Generates formatted markdown documentation
- Organizes components by category
- Includes import paths for easy reference

### 3. Custom Components

Create custom prototype components with the \`user00_\` prefix:
- Prototype components: Place in \`/src/components/custom/\`
- Standard components: Use from \`/src/components/prosera/\` (protected, do not modify)
- Follow TypeScript patterns
- Use Tailwind CSS for styling
- Compose from existing components

## 💻 Development

### Building for Production

\`\`\`bash
npm run build
npm start
\`\`\`

### Linting

\`\`\`bash
npm run lint
\`\`\`

### Adding New Components

1. **ShadCN UI Components**: Use the ShadCN CLI or add manually to \`/src/components/ui/\`
2. **ShadCN Studio Components**: Add to \`/src/components/shadcn-studio/\` in appropriate subdirectory
3. **Custom Prototype Components**: Create in \`/src/components/custom/\` with \`user00_\` prefix
4. **Standard Prosera Components**: Use from \`/src/components/prosera/\` (protected infrastructure)

### Sidebar Configuration

You can customize the sidebar menu in two ways:

#### Option 1: Using the Visual Editor (Recommended for PMs)

Navigate to **Settings > Menu** (\`/settings/menu\`) in the application:

- **Visual Interface**: No coding required - use the UI to make changes
- **Add/Remove Items**: Easily add or remove menu items with buttons
- **Reorder Items**: Drag and drop to reorder menu items
- **Change Labels & Icons**: Click to edit labels and pick icons from a visual icon picker
- **Configure Links**: Use the page selector to link to available routes
- **Add Badges**: Add notification badges to menu items
- **Live Preview**: See changes in real-time as you edit
- **Auto-Save**: Changes automatically persist to \`src/config/sidebar-menu.ts\`

This is the easiest method for non-technical users and Product Managers.

#### Option 2: Manual File Editing (For Developers)

Edit \`/src/config/sidebar-menu.ts\` directly in your code editor:

\`\`\`typescript
export const sidebarSections: SidebarSection[] = [
  {
    groupLabel: "Navigation",
    items: [
      {
        icon: LayoutDashboardIcon,
        label: "Dashboard",
        href: "/",
      },
      {
        icon: UsersIcon,
        label: "Users",
        href: "/users",
        badge: "5",
      },
    ],
  },
]
\`\`\`

**When to use manual editing:**
- You prefer working directly with code
- You need to make bulk changes
- You're comfortable with TypeScript
- You want version control for menu changes

**Note:** Both methods modify the same file (\`src/config/sidebar-menu.ts\`), so you can switch between them. Changes made in the visual editor will be reflected in the file, and manual edits will appear in the visual editor when you reload the page.

## 📖 Documentation

- **\`PROSERA-COMPONENTS.md\`**: Complete component reference with usage examples
- **\`PM-QUICKSTART.md\`**: Quick start guide for Product Managers
- **\`.cursorrules\`**: Cursor AI configuration and rules

## 🎨 Styling

The project uses Tailwind CSS with design tokens:
- Colors: \`bg-background\`, \`bg-card\`, \`text-foreground\`, \`text-muted-foreground\`
- Spacing: \`p-4\`, \`p-6\`, \`gap-4\`, \`gap-6\`
- Typography: \`text-sm\`, \`text-lg\`, \`font-medium\`, \`font-semibold\`

Always use the \`cn()\` utility from \`@/lib/utils\` for className merging.

## 🤖 AI-Assisted Development

This project is optimized for use with Cursor AI. The \`.cursorrules\` file contains rules that help AI understand:

- Component locations and naming conventions
- Frame vs. content area boundaries
- How to create custom components
- Sidebar configuration patterns

Example prompts:
- "Add a Card component with a heading 'Recent Activity' and a list of 3 items"
- "Create a data table using data-table-11 with columns: Name, Email, Status"
- "Add a date range picker above the table"

## 📝 License

This project is private and proprietary.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [ShadCN UI](https://ui.shadcn.com/) - Component library
- [ShadCN Studio](https://shadcnstudio.com/) - Additional components
- [Lucide React](https://lucide.dev/) - Icon library
- [Tailwind CSS](https://tailwindcss.com/) - Styling framework

---

**Built for Product Managers who want to prototype fast, without deep technical knowledge.**
`
}

export async function POST() {
  try {
    const readmeContent = await generateReadme()
    await writeFile(OUTPUT_FILE, readmeContent, "utf-8")
    
    return NextResponse.json({ 
      success: true, 
      message: "README.md generated successfully"
    })
  } catch (error: unknown) {
    console.error("Error generating README.md:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const content = await readFile(OUTPUT_FILE, "utf-8")
    return NextResponse.json({ success: true, content })
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}


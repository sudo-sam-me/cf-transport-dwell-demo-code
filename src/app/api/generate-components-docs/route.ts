import { NextResponse } from "next/server"
import { readdir, readFile, stat, writeFile } from "fs/promises"
import { join } from "path"
import { getErrorMessage } from "@/lib/error-utils"

const COMPONENTS_DIR = join(process.cwd(), "src", "components")
const OUTPUT_FILE = join(process.cwd(), "PROSERA-COMPONENTS.md")

interface ComponentInfo {
  name: string
  path: string
  category: "ui" | "builder" | "complete" | "custom" | "prosera" | "shadcn-studio"
  subcategory?: string
  description?: string
  importPath: string
}

async function scanComponents(): Promise<ComponentInfo[]> {
  const components: ComponentInfo[] = []

  // Scan UI components
  const uiDir = join(COMPONENTS_DIR, "ui")
  try {
    const uiFiles = await readdir(uiDir)
    for (const file of uiFiles) {
      if (file.endsWith(".tsx") || file.endsWith(".ts")) {
        const name = file.replace(/\.(tsx|ts)$/, "")
        components.push({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          path: join(uiDir, file),
          category: "ui",
          importPath: `@/components/ui/${name}`,
        })
      }
    }
  } catch (error: unknown) {
    console.error("Error scanning UI components:", getErrorMessage(error))
  }

  // Scan Builder components
  const builderDir = join(COMPONENTS_DIR, "builder")
  try {
    const builderFiles = await readdir(builderDir)
    for (const file of builderFiles) {
      if (file.endsWith(".tsx") || file.endsWith(".ts")) {
        const name = file.replace(/\.(tsx|ts)$/, "")
        components.push({
          name: name.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
          path: join(builderDir, file),
          category: "builder",
          importPath: `@/components/builder/${name}`,
        })
      }
    }
  } catch (error: unknown) {
    console.error("Error scanning Builder components:", getErrorMessage(error))
  }

  // Scan Complete components
  const completeDir = join(COMPONENTS_DIR, "complete")
  try {
    const completeFiles = await readdir(completeDir)
    for (const file of completeFiles) {
      if (file.endsWith(".tsx") || file.endsWith(".ts")) {
        const name = file.replace(/\.(tsx|ts)$/, "")
        components.push({
          name: name.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
          path: join(completeDir, file),
          category: "complete",
          importPath: `@/components/complete/${name}`,
        })
      }
    }
  } catch (error: unknown) {
    console.error("Error scanning Complete components:", getErrorMessage(error))
  }

  // Scan Prosera standard components
  const proseraDir = join(COMPONENTS_DIR, "prosera")
  try {
    const proseraFiles = await readdir(proseraDir)
    for (const file of proseraFiles) {
      if (file.endsWith(".tsx") || file.endsWith(".ts")) {
        const name = file.replace(/\.(tsx|ts)$/, "").replace(/^user00_/, "")
        components.push({
          name: name.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
          path: join(proseraDir, file),
          category: "prosera",
          importPath: `@/components/prosera/${file.replace(/\.(tsx|ts)$/, "")}`,
        })
      }
    }
  } catch (error: unknown) {
    console.error("Error scanning prosera components:", getErrorMessage(error))
  }

  // Scan Custom components
  const customDir = join(COMPONENTS_DIR, "custom")
  try {
    const customFiles = await readdir(customDir)
    for (const file of customFiles) {
      if (file.endsWith(".tsx") || file.endsWith(".ts")) {
        const name = file.replace(/\.(tsx|ts)$/, "").replace(/^user00_/, "")
        components.push({
          name: name.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
          path: join(customDir, file),
          category: "custom",
          importPath: `@/components/custom/${file.replace(/\.(tsx|ts)$/, "")}`,
        })
      }
    }
  } catch (error: unknown) {
    console.error("Error scanning custom components:", getErrorMessage(error))
  }

  return components
}

async function extractComponentInfo(component: ComponentInfo): Promise<string> {
  try {
    const content = await readFile(component.path, "utf-8")
    
    // Try to extract JSDoc comments or component description
    const jsDocMatch = content.match(/\/\*\*[\s\S]*?\*\//)
    if (jsDocMatch) {
      const jsDoc = jsDocMatch[0]
      const descMatch = jsDoc.match(/\*\s+(.+)/)
      if (descMatch) {
        return descMatch[1].trim()
      }
    }
    
    // Try to find component purpose in comments
    const purposeMatch = content.match(/\/\/\s*Purpose[:\s]+(.+)/i) || 
                        content.match(/\/\*\s*Purpose[:\s]+(.+?)\s*\*\//i)
    if (purposeMatch) {
      return purposeMatch[1].trim()
    }
    
    // Default descriptions based on component name
    const nameLower = component.name.toLowerCase()
    if (nameLower.includes("table")) return "Data table component"
    if (nameLower.includes("chart")) return "Chart visualization component"
    if (nameLower.includes("dialog")) return "Modal dialog component"
    if (nameLower.includes("dropdown")) return "Dropdown menu component"
    if (nameLower.includes("button")) return "Button group component"
    if (nameLower.includes("date") || nameLower.includes("picker")) return "Date picker component"
    
    return "Component for UI display"
  } catch (error: unknown) {
    console.error("Error extracting component info:", getErrorMessage(error))
    return "Component for UI display"
  }
}

function generateMarkdown(components: ComponentInfo[], descriptions: Map<string, string>): string {
  const uiComponents = components.filter(c => c.category === "ui").sort((a, b) => a.name.localeCompare(b.name))
  const shadcnComponents = components.filter(c => c.category === "shadcn-studio").sort((a, b) => {
    if (a.subcategory !== b.subcategory) {
      return (a.subcategory || "").localeCompare(b.subcategory || "")
    }
    return a.name.localeCompare(b.name)
  })
  const customComponents = components.filter(c => c.category === "custom").sort((a, b) => a.name.localeCompare(b.name))

  let markdown = `# PROSERA COMPONENT LIBRARY - QUICK REFERENCE

## How to Use This Guide
When prompting Cursor AI, reference components by name. Example:
- "Add a Badge showing 'New' next to the menu item"
- "Create a Table with sorting using data-table-11"
- "Use button-group-07 for the action buttons"

---

## STANDARD COMPONENTS (src/components/ui/)

`

  // Generate UI components section
  for (const comp of uiComponents) {
    const desc = descriptions.get(comp.path) || "UI component"
    markdown += `### ${comp.name}
**Purpose:** ${desc}
**Import:** \`${comp.importPath}\`

`
  }

  markdown += `---

## SHADCN STUDIO COMPONENTS (src/components/shadcn-studio/)

`

  // Group ShadCN components by subcategory
  const byCategory = new Map<string, ComponentInfo[]>()
  for (const comp of shadcnComponents) {
    const cat = comp.subcategory || "other"
    if (!byCategory.has(cat)) {
      byCategory.set(cat, [])
    }
    byCategory.get(cat)!.push(comp)
  }

  for (const [category, comps] of Array.from(byCategory.entries()).sort()) {
    const categoryName = category.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
    markdown += `### ${categoryName}\n\n`
    
    for (const comp of comps) {
      const desc = descriptions.get(comp.path) || "Component for UI display"
      const kebabName = comp.importPath.split("/").pop() || comp.name.toLowerCase().replace(/\s+/g, "-")
      markdown += `**${comp.name}** (${kebabName})
**Purpose:** ${desc}
**Import:** \`${comp.importPath}\`

`
    }
  }

  if (customComponents.length > 0) {
    markdown += `---

## CUSTOM COMPONENTS (src/components/custom/)

`
    for (const comp of customComponents) {
      const desc = descriptions.get(comp.path) || "Custom component"
      markdown += `### ${comp.name}
**Purpose:** ${desc}
**Import:** \`${comp.importPath}\`

`
    }
  }

  markdown += `---

## TIPS FOR PROMPTING

1. **Be specific about which variant:** "Use data-table-11" not just "add a table"
2. **Describe the data:** "Create a table with columns: Name, Email, Status, Actions"
3. **Mention interactions:** "Add sorting to the Name column" or "Make it filterable"
4. **Reference existing layout:** "Add this below the header" or "Put this in the main content area"

---

## NEED MORE COMPONENTS?

If you need a component that's not listed here:
1. Check shadcn/ui documentation: https://ui.shadcn.com
2. Check shadcn-studio: https://shadcnstudio.com
3. Ask to add new components to this framework
`

  return markdown
}

export async function POST() {
  try {
    // Scan all components
    const components = await scanComponents()
    
    // Extract descriptions for each component
    const descriptions = new Map<string, string>()
    for (const comp of components) {
      const desc = await extractComponentInfo(comp)
      descriptions.set(comp.path, desc)
    }
    
    // Generate markdown
    const markdown = generateMarkdown(components, descriptions)
    
    // Write to file
    await writeFile(OUTPUT_FILE, markdown, "utf-8")
    
    return NextResponse.json({ 
      success: true, 
      message: `Generated PROSERA-COMPONENTS.md with ${components.length} components`,
      componentCount: components.length
    })
  } catch (error: unknown) {
    console.error("Error generating components docs:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const components = await scanComponents()
    return NextResponse.json({ success: true, components })
  } catch (error: unknown) {
    console.error("Error scanning components:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}


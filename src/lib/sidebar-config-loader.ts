import * as Icons from "lucide-react"
import type React from "react"

export type MenuSubItem = {
  label: string
  href: string
  badge?: string
}

export type MenuItemConfig = {
  icon: string
  label: string
  href?: string
  badge?: string
  items?: MenuSubItem[]
}

export type SidebarSectionConfig = {
  groupLabel?: string
  items: MenuItemConfig[]
}

export type SidebarConfig = {
  appName: string
  tabTitle?: string
  logo?: string
  favicon?: string
  mainMenuItems: MenuItemConfig[]
  sidebarSections: SidebarSectionConfig[]
}

export type RenderedMenuItem = {
  icon: React.ElementType
  label: string
  href?: string
  badge?: string
  items?: MenuSubItem[]
}

// Helper to convert icon string to icon component
const iconRegistry = Icons as unknown as Record<string, React.ElementType>

export const getIconComponent = (iconName: string): React.ElementType => {
  return (
    iconRegistry[`${iconName}Icon`] ||
    iconRegistry[iconName] ||
    Icons.LayoutDashboardIcon
  )
}

// Convert config items to renderable items
export const convertToRenderedItems = (items: MenuItemConfig[]): RenderedMenuItem[] => {
  return items.map(item => ({
    icon: getIconComponent(item.icon),
    label: item.label,
    href: item.href,
    badge: item.badge,
    items: item.items,
  }))
}

const getDefaultConfig = (): SidebarConfig => ({
  appName: "Prosera",
  tabTitle: "Prosera Component Library",
  logo: undefined,
  favicon: undefined,
  mainMenuItems: [
    { icon: "LayoutDashboard", label: "BluePilot", href: "/" },
    { icon: "LayoutDashboard", label: "DF-MOQ", href: "/df-moq" },
  ],
  sidebarSections: [
    {
      groupLabel: "Useful Pages",
      items: [
        { icon: "FileText", label: "My Files", href: "#" },
        { icon: "Users", label: "Shared with me", href: "#", badge: "3" },
        { icon: "Clock", label: "Recent Files", href: "#" },
        { icon: "Star", label: "Starred files", href: "#" },
        { icon: "Trash", label: "Recycle Bin", href: "#" },
      ],
    },
    {
      groupLabel: "File Organization",
      items: [
        { icon: "Folder", label: "Folders", href: "#" },
        { icon: "Server", label: "Storage Management", items: [
          { label: "Cloud Storage", href: "#" },
          { label: "Local Storage", href: "#" },
        ]},
        { icon: "FileText", label: "File Details", href: "#" },
        { icon: "Settings", label: "Workspace", href: "#" },
        { icon: "Users", label: "Activity Logs", items: [
          { label: "User Activity", href: "#", badge: "5" },
          { label: "File Changes", href: "#" },
        ]},
      ],
    },
    {
      groupLabel: "Settings",
      items: [
        { icon: "Settings", label: "Settings", items: [
          { label: "Menu", href: "/settings/menu" },
          { label: "Snapshot", href: "/settings/snapshot" },
          { label: "Changelog", href: "/settings/changelog" },
          { label: "Layout", href: "/settings/layout" },
          { label: "Export", href: "/settings/export" },
          { label: "Integrations", href: "/settings/integration" },
        ]},
      ],
    },
  ],
})

const ensureSettings = (config: SidebarConfig): SidebarConfig => {
  const settingsSection = config.sidebarSections.find(
    section => section.groupLabel === "Settings"
  )

  if (!settingsSection) {
    return {
      ...config,
      sidebarSections: [
        ...config.sidebarSections,
        {
          groupLabel: "Settings",
          items: [
            { icon: "Settings", label: "Settings", items: [
              { label: "Menu", href: "/settings/menu" },
              { label: "Snapshot", href: "/settings/snapshot" },
              { label: "Changelog", href: "/settings/changelog" },
              { label: "Layout", href: "/settings/layout" },
              { label: "Export", href: "/settings/export" },
              { label: "Integrations", href: "/settings/integration" },
            ]},
          ],
        },
      ],
    }
  }

  return {
    ...config,
    sidebarSections: config.sidebarSections.map(section =>
      section.groupLabel === "Settings"
        ? {
            ...section,
            items: section.items.map(item => {
              if (item.label === "Settings" && item.items) {
                const menuItem = item.items.find(sub => sub.label === "Menu")
                const integrationsItem = item.items.find(sub => sub.label === "Integrations")
                const snapshotItem = item.items.find(sub => sub.label === "Snapshot")
                const changelogItem = item.items.find(sub => sub.label === "Changelog")
                const layoutItem = item.items.find(sub => sub.label === "Layout")
                const exportItem = item.items.find(sub => sub.label === "Export")
                const otherItems = item.items.filter(sub => 
                  sub.label !== "Menu" && 
                  sub.label !== "Integrations" &&
                  sub.label !== "Snapshot" && 
                  sub.label !== "Changelog" && 
                  sub.label !== "Layout" &&
                  sub.label !== "Export"
                )
                
                return {
                  ...item,
                  items: [
                    menuItem || { label: "Menu", href: "/settings/menu" },
                    snapshotItem || { label: "Snapshot", href: "/settings/snapshot" },
                    changelogItem || { label: "Changelog", href: "/settings/changelog" },
                    layoutItem || { label: "Layout", href: "/settings/layout" },
                    ...otherItems,
                    exportItem || { label: "Export", href: "/settings/export" },
                    integrationsItem || { label: "Integrations", href: "/settings/integration" },
                  ]
                }
              }
              return item
            }),
          }
        : section
    ),
  }
}

// Parse JSON config - much simpler than parsing TypeScript!
export const parseConfigFile = (config: SidebarConfig | null): SidebarConfig => {
  // If config is null or invalid, return defaults
  if (!config || typeof config !== "object") {
    return getDefaultConfig()
  }

  // Validate required fields
  if (!config.appName || !Array.isArray(config.mainMenuItems) || !Array.isArray(config.sidebarSections)) {
    console.warn("Invalid config structure, using defaults")
    return getDefaultConfig()
  }

  // Ensure Settings section is always present
  return ensureSettings(config)
}

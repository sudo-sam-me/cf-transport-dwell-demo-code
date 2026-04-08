import type { ElementType } from "react"
import {
  ClockIcon,
  FileTextIcon,
  FolderIcon,
  LayoutDashboardIcon,
  ServerIcon,
  SettingsIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
} from "lucide-react"

/**
 * SIDEBAR MENU CONFIGURATION - WITH EXPORT AND CHANGELOG
 * 
 * This is the template file that includes the Export and Changelog submenus.
 * During full export, this file is copied to sidebar-menu.ts
 * 
 * This file controls all sidebar menu items, labels, icons, and organization.
 * Product Managers can safely edit this file to customize the sidebar for their prototype.
 * 
 * WHAT YOU CAN CHANGE:
 * - App name and branding
 * - Menu item labels
 * - Menu item icons (import from lucide-react)
 * - Menu item hrefs (links)
 * - Add/remove menu items
 * - Add/remove sections
 * - Add/remove badges
 * - Submenu items
 * 
 * HOW TO USE SUBMENUS:
 * Instead of 'href', use 'items' with an array of submenu items:
 * {
 *   icon: FolderIcon,
 *   label: "Parent Item",
 *   items: [
 *     { label: "Submenu Item 1", href: "#" },
 *     { label: "Submenu Item 2", href: "#", badge: "5" }
 *   ]
 * }
 */

// Type definitions (do not modify)
export type MenuSubItem = {
  label: string
  href: string
  badge?: string
}

export type MenuItem = {
  icon: ElementType
  label: string
} & (
  | {
      href: string
      badge?: string
      items?: never
    }
  | { href?: never; badge?: never; items: MenuSubItem[] }
)

export type SidebarSection = {
  groupLabel?: string
  items: MenuItem[]
}

// ============================================================================
// SIDEBAR CONFIGURATION - EDIT BELOW THIS LINE
// ============================================================================

/**
 * Application branding shown at the top of the sidebar
 */
export const sidebarBranding = {
  appName: "Prosera",
  tabTitle: "Prosera Component Library",
}

/**
 * Main menu items (shown at the top, no group label)
 */
export const mainMenuItems: MenuItem[] = [
  {
    icon: LayoutDashboardIcon,
    label: "BluePilot",
    href: "/",
  },
  {
    icon: LayoutDashboardIcon,
    label: "DF-MOQ",
    href: "/df-moq",
  }
]

/**
 * Sidebar sections with group labels
 * Each section will be rendered as a separate group in the sidebar
 */
export const sidebarSections: SidebarSection[] = [
  // Section 1: Useful Pages
  {
    groupLabel: "Useful Pages",
    items: [
      {
        icon: FileTextIcon,
        label: "My Files",
        href: "#",
      },
      {
        icon: UsersIcon,
        label: "Shared with me",
        href: "#",
        badge: "3",
      },
      {
        icon: ClockIcon,
        label: "Recent Files",
        href: "#",
      },
      {
        icon: StarIcon,
        label: "Starred files",
        href: "#",
      },
      {
        icon: TrashIcon,
        label: "Recycle Bin",
        href: "#",
      },
    ],
  },
  
  // Section 2: File Organization
  {
    groupLabel: "File Organization",
    items: [
      {
        icon: FolderIcon,
        label: "Folders",
        href: "#",
      },
      {
        icon: ServerIcon,
        label: "Storage Management",
        items: [
          { label: "Cloud Storage", href: "#" },
          { label: "Local Storage", href: "#" },
        ],
      },
      {
        icon: FileTextIcon,
        label: "File Details",
        href: "#",
      },
      {
        icon: SettingsIcon,
        label: "Workspace",
        href: "#",
      },
      {
        icon: UsersIcon,
        label: "Activity Logs",
        items: [
          { label: "User Activity", href: "#", badge: "5" },
          { label: "File Changes", href: "#" },
        ],
      },
    ],
  },
  
  // Section 3: Settings (WITH Export and Changelog submenus, plus Integrations)
  {
    groupLabel: "Settings",
    items: [
      {
        icon: SettingsIcon,
        label: "Settings",
        items: [
          { label: "Menu", href: "/settings/menu" },
          { label: "Snapshot", href: "/settings/snapshot" },
          { label: "Changelog", href: "/settings/changelog" },
          { label: "Layout", href: "/settings/layout" },
          { label: "Export", href: "/settings/export" },
          { label: "Integrations", href: "/settings/integration" },
        ],
      },
    ],
  },
]

/**
 * Sidebar footer configuration
 */
export const sidebarFooter = {
  showUpgradeCard: false,
  showPlaceholder: true,
  upgradeCard: {
    title: "Upgrade Your Plan",
    currentUsage: "10.4GB",
    totalCapacity: "15GB",
    progressPercentage: 70,
    ctaLabel: "Upgrade Now",
    ctaHref: "#",
  },
}


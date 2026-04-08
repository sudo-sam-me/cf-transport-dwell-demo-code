/**
 * API Route: Initialize Page
 * POST /api/page/initialize
 * Creates a new page with page.tsx and .layout.json files
 */

import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir, access } from "fs/promises"
import { join, dirname } from "path"
import { generateDefaultLayout } from "@/lib/layout-generator"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

/**
 * Generate page.tsx content with layout system integration
 */
function generatePageContent(pageName: string, pageRoute: string, isSettingsPage: boolean): string {
  if (isSettingsPage) {
    // Settings pages don't use layout system
    return `"use client"

export default function Page() {
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-3xl font-bold mb-4">${pageName}</h1>
      <p className="text-muted-foreground">This page is under construction.</p>
    </div>
  )
}
`
  }

  // Regular pages use layout system with full frame
  return `"use client"

// AUTO-GENERATED: IMPORTS START - DO NOT MODIFY
import { usePathname } from "next/navigation"
import Link from "next/link"
import React, { useState } from "react"
import { ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon, FileCode } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

import LanguageDropdown from "@/components/builder/dropdown-language"
import ActivityDialog from "@/components/builder/dialog-activity"
import NotificationDropdown from "@/components/builder/dropdown-notification"
import ProfileDropdown from "@/components/builder/dropdown-profile"
import { User00DarkModeToggle } from "@/components/prosera/user00_dark-mode-toggle"
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"

import { useLayout } from "@/hooks/use-layout"
import { ComponentRenderer } from "@/components/prosera/component-renderer"
import { ComponentReferenceList } from "@/components/prosera/component-reference-list"
import { PageComponentsProvider } from "@/components/prosera/page-components-context"
import { usePageComponents } from "@/hooks/use-page-components"
import {
  type MenuSubItem,
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
  convertToRenderedItems,
} from "@/lib/sidebar-config-loader"
import type { SpacingConfig } from "@/config/layout-spacing"
import { DEFAULT_SPACING_CONFIG } from "@/config/layout-spacing"
// AUTO-GENERATED: IMPORTS END - DO NOT MODIFY

const SidebarGroupedMenuItems = ({ data, groupLabel }: { data: RenderedMenuItem[]; groupLabel?: string }) => {
  const pathname = usePathname()
  
  const isPathActive = React.useCallback(
    (href: string | undefined): boolean => {
      if (!href || href === '#' || href === '') return false
      
      const hrefPath = href.split('#')[0].trim()
      const currentPath = pathname.split('#')[0].trim()
      
      if (hrefPath === '/') {
        return currentPath === '/'
      }
      
      if (currentPath === hrefPath) {
        return true
      }
      
      if (currentPath.startsWith(hrefPath + '/')) {
        return true
      }
      
      return false
    },
    [pathname]
  )
  
  const hasActiveChild = React.useCallback(
    (items?: MenuSubItem[]): boolean => {
      if (!items) return false
      return items.some(subItem => isPathActive(subItem.href))
    },
    [isPathActive]
  )
  
  const [manualStates, setManualStates] = useState<Record<string, boolean>>({})
  
  const openStates = React.useMemo(() => {
    const combined: Record<string, boolean> = {}
    data.forEach((item) => {
      if (item.items) {
        const childActive = hasActiveChild(item.items)
        combined[item.label] = childActive ? true : (manualStates[item.label] ?? false)
      }
    })
    return combined
  }, [data, manualStates, hasActiveChild])
  
  return (
    <SidebarGroup>
      {groupLabel && <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {data.map((item) => {
            const itemActive = isPathActive(item.href)
            const childActive = hasActiveChild(item.items)
            const isOpen = openStates[item.label] ?? false
            
            if (item.items) {
              return (
                <Collapsible 
                  className="group/collapsible" 
                  key={item.label}
                  open={isOpen}
                  onOpenChange={(open) => {
                    const currentChildActive = hasActiveChild(item.items)
                    if (!currentChildActive) {
                      setManualStates(prev => ({ ...prev, [item.label]: open }))
                    }
                  }}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton 
                        tooltip={item.label}
                        isActive={childActive && !isOpen}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem) => {
                          const subItemActive = isPathActive(subItem.href)
                          return (
                            <SidebarMenuSubItem key={subItem.label}>
                              <SidebarMenuSubButton 
                                className="justify-between" 
                                asChild
                                isActive={subItemActive}
                              >
                                <Link href={subItem.href}>
                                  {subItem.label}
                                  {subItem.badge && (
                                    <span className="bg-primary/10 flex h-5 min-w-5 items-center justify-center rounded-full text-xs">
                                      {subItem.badge}
                                    </span>
                                  )}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )
            } else {
              return (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton tooltip={item.label} asChild isActive={itemActive}>
                    <Link href={item.href || "#"}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.badge && <SidebarMenuBadge className="bg-primary/10 rounded-full">{item.badge}</SidebarMenuBadge>}
                </SidebarMenuItem>
              )
            }
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export default function Page() {
  const [config, setConfig] = React.useState<{
    branding: { appName: string; logo?: string; tabTitle?: string }
    mainMenuItems: RenderedMenuItem[]
    sidebarSections: { groupLabel?: string; items: RenderedMenuItem[] }[]
    sidebarFooter: { showUpgradeCard: boolean; showPlaceholder: boolean }
  } | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [showComponentReference, setShowComponentReference] = React.useState(false)
  const [spacingConfig, setSpacingConfig] = React.useState<SpacingConfig>(DEFAULT_SPACING_CONFIG)

  const { 
    layout, 
    loading: layoutLoading, 
    layoutItems,
    removeComponent
  } = useLayout("${pageRoute}")
  
  // Sync page components on load (copies from builder/complete to local directory)
  usePageComponents()

  // Load config from file on mount
  React.useEffect(() => {
    fetch("/api/sidebar-config")
      .then((res) => res.json())
      .then((data) => {
        let parsed: SidebarConfig
        if (data.success && data.config) {
          parsed = parseConfigFile(data.config)
        } else {
          parsed = parseConfigFile(null)
        }
        
        const renderedMainMenuItems = convertToRenderedItems(parsed.mainMenuItems)
        const renderedSections = parsed.sidebarSections.map(section => ({
          groupLabel: section.groupLabel,
          items: convertToRenderedItems(section.items),
        }))
        
        setConfig({
          branding: {
            appName: parsed.appName,
            logo: parsed.logo,
            tabTitle: parsed.tabTitle,
          },
          mainMenuItems: renderedMainMenuItems,
          sidebarSections: renderedSections,
          sidebarFooter: {
            showUpgradeCard: false,
            showPlaceholder: true,
          },
        })
        
        if (parsed.tabTitle) {
          document.title = parsed.tabTitle
        }
        
        setLoading(false)
      })
      .catch((err) => {
        console.error("Failed to load config:", err)
        const defaultConfig = parseConfigFile(null)
        const renderedMainMenuItems = convertToRenderedItems(defaultConfig.mainMenuItems)
        const renderedSections = defaultConfig.sidebarSections.map(section => ({
          groupLabel: section.groupLabel,
          items: convertToRenderedItems(section.items),
        }))
        setConfig({
          branding: {
            appName: defaultConfig.appName,
            logo: defaultConfig.logo,
            tabTitle: defaultConfig.tabTitle,
          },
          mainMenuItems: renderedMainMenuItems,
          sidebarSections: renderedSections,
          sidebarFooter: {
            showUpgradeCard: false,
            showPlaceholder: true,
          },
        })
        setLoading(false)
      })
  }, [])

  // Load spacing configuration
  React.useEffect(() => {
    fetch("/api/layout-spacing/read")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config) {
          setSpacingConfig(data.config)
        }
      })
      .catch((err) => {
        console.error("Failed to load spacing config:", err)
      })
  }, [])

  if (loading || !config) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // Filter to only show layout items with assigned components
  const layoutItemsWithComponents = layoutItems.filter(p => p.component !== null)

  // Group layout items by row
  const rowGroups = layoutItemsWithComponents.reduce((groups, item) => {
    const row = item.row
    if (!groups[row]) {
      groups[row] = []
    }
    groups[row].push(item)
    return groups
  }, {} as Record<number, typeof layoutItemsWithComponents>)

  // Sort rows numerically
  const sortedRows = Object.keys(rowGroups)
    .map(Number)
    .sort((a, b) => a - b)

  // Component map will be created by sync API when components are copied
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pageComponents: Map<string, React.ComponentType<any>> = new Map()
  
  return (
    <PageComponentsProvider components={pageComponents}>
      <div className="flex min-h-dvh w-full">
        <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <User00SidebarBranding 
                href="#" 
                logo={config.branding.logo}
                appName={config.branding.appName}
              />
              <SidebarMenuItem className="px-2 [[data-state=collapsed]_&]:hidden">
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center pl-3 text-sidebar-foreground/80 peer-disabled:opacity-50">
                    <SearchIcon className="size-4" />
                    <span className="sr-only">Search</span>
                  </div>
                  <Input
                    type="text"
                    placeholder="Search"
                    className="peer border-white/25 bg-white/10 pl-9 text-sidebar-foreground placeholder:text-sidebar-foreground/50"
                  />
                </div>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroupedMenuItems data={config.mainMenuItems} />
            {config.sidebarSections.map((section) => (
              <SidebarGroupedMenuItems
                key={section.groupLabel || "main"}
                data={section.items}
                groupLabel={section.groupLabel}
              />
            ))}
          </SidebarContent>

          {(config.sidebarFooter.showUpgradeCard || config.sidebarFooter.showPlaceholder) && (
            <SidebarFooter className="[[data-state=collapsed]_&]:hidden">
              <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4 min-h-[140px]">
                {/* Placeholder space */}
              </div>
            </SidebarFooter>
          )}
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 z-50 border-b">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 sm:px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="[&_svg]:!size-5" />
                <Separator orientation="vertical" className="hidden !h-4 sm:block" />
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                <User00DarkModeToggle />
                <LanguageDropdown
                  trigger={
                    <Button variant="ghost" size="icon">
                      <LanguagesIcon />
                    </Button>
                  }
                />
                <ActivityDialog
                  trigger={
                    <Button variant="ghost" size="icon">
                      <ActivityIcon />
                    </Button>
                  }
                />
                <NotificationDropdown
                  trigger={
                    <Button variant="ghost" size="icon" className="relative">
                      <BellIcon />
                      <span className="bg-destructive absolute right-2.5 top-2 size-2 rounded-full" />
                    </Button>
                  }
                />
                <ProfileDropdown
                  trigger={
                    <Button
                      variant="ghost"
                      className="group h-full p-0 font-normal text-sidebar-foreground hover:bg-accent hover:!text-black data-[state=open]:bg-accent data-[state=open]:!text-black sm:pr-1"
                    >
                      <Avatar className="size-9.5 rounded-md">
                        <AvatarImage src="https://cdn.shadcnstudio.com/ss-assets/avatar/avatar-1.png" />
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <div className="hidden flex-col items-start gap-0.5 sm:flex md:max-lg:hidden">
                        <span className="text-sm font-medium">John Doe</span>
                        <span className="text-xs opacity-70 group-hover:opacity-100">Admin</span>
                      </div>
                    </Button>
                  }
                />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold">${pageName}</h1>
                <Button
                  onClick={() => setShowComponentReference(true)}
                  variant="outline"
                  className="gap-2"
                >
                  <FileCode className="size-4" />
                  Component Reference
                </Button>
              </div>

              {layoutLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                  <p className="text-muted-foreground">Loading layout...</p>
                </div>
              ) : !layout ? (
                <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/50 bg-muted/30 p-12 min-h-[400px]">
                  <div className="text-center space-y-3">
                    <p className="text-lg font-medium text-foreground">
                      No layout found
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Layout file will be created automatically.
                    </p>
                  </div>
                </div>
              ) : layoutItemsWithComponents.length === 0 ? (
                <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/50 bg-muted/30 p-12 min-h-[400px]">
                  <div className="text-center space-y-3">
                    <p className="text-lg font-medium text-foreground">
                      No components yet
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Add components to this page to get started
                    </p>
                  </div>
                </div>
              ) : (
                <div className={\`\${spacingConfig.betweenComponents}\`}>
                  {sortedRows.map((row, rowIndex) => {
                    const layoutItemsInRow = [...(rowGroups[row] ?? [])].sort(
                      (a, b) => a.col - b.col
                    )

                    const columnCount = Math.max(layoutItemsInRow.length, 1)
                    
                    // Calculate equal spans within 12-column grid
                    // Distribute remainder more evenly across all columns
                    const baseSpan = Math.floor(12 / columnCount)
                    const remainder = 12 % columnCount
                    
                    // Distribute remainder evenly (not just to first columns)
                    const spans: number[] = []
                    for (let i = 0; i < columnCount; i++) {
                      // Distribute remainder by giving extra span to columns in a round-robin fashion
                      const extraSpan = i < remainder ? 1 : 0
                      spans.push(baseSpan + extraSpan)
                    }

                    return (
                      <div key={row}>
                        {rowIndex === 0 && (
                          <div className={\`\${spacingConfig.componentToTitle}\`} />
                        )}
                        <div
                          className={\`w-full grid grid-cols-12 \${spacingConfig.betweenColumns}\`}
                        >
                          {layoutItemsInRow.map((item, index) => {
                            const span = spans[index] || baseSpan
                            const start = index === 0 
                              ? 1 
                              : spans.slice(0, index).reduce((sum, s) => sum + s, 0) + 1

                            return (
                              <div
                                key={item.id}
                                className="w-full min-w-0 max-w-full overflow-hidden"
                                style={{
                                  gridColumn: \`\${start} / span \${span}\`,
                                }}
                              >
                                <ComponentRenderer
                                  placeholder={item}
                                  onRemoveComponent={removeComponent}
                                />
                              </div>
                            )
                          })}
                        </div>
                        {rowIndex === sortedRows.length - 1 && (
                          <div className={\`\${spacingConfig.componentToFooter}\`} />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </main>

          <footer>
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 max-lg:flex-col sm:px-6">
              <p className="text-muted-foreground text-center text-sm text-balance">
                {\`©\${new Date().getFullYear()}\`}{" "}
                <a href="#" className="text-primary">
                  Prosera Inc
                </a>
              </p>

              <div className="text-muted-foreground *:hover:text-primary flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm whitespace-nowrap">
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Use</a>
                <a href="#">Help Center</a>
              </div>
            </div>
          </footer>
        </div>
      </SidebarProvider>

      <ComponentReferenceList 
        isOpen={showComponentReference} 
        onClose={() => setShowComponentReference(false)} 
      />
      </div>
    </PageComponentsProvider>
  )
}
`
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageName, pageRoute } = body

    if (!pageName || !pageRoute) {
      return NextResponse.json(
        { success: false, error: "Missing pageName or pageRoute" },
        { status: 400 }
      )
    }

    // Validate route format
    if (!pageRoute.startsWith("/")) {
      return NextResponse.json(
        { success: false, error: "pageRoute must start with /" },
        { status: 400 }
      )
    }

    // Check if it's a settings page
    const isSettingsPage = pageRoute.startsWith("/settings/")

    // Convert route to file path
    // e.g., "/dashboard" -> "src/app/dashboard"
    // e.g., "/settings/menu" -> "src/app/settings/menu"
    const routePath = pageRoute === "/" ? "" : pageRoute.slice(1) // Remove leading slash
    const pageDir = join(process.cwd(), "src", "app", routePath)
    const pageFilePath = join(pageDir, "page.tsx")
    const layoutFilePath = join(pageDir, ".layout.json")

    // Check if page already exists
    try {
      await access(pageFilePath)
      return NextResponse.json(
        { success: false, error: "Page already exists" },
        { status: 409 }
      )
    } catch (error: unknown) {
      // File doesn't exist, which is what we want
      if (!isErrnoException(error) || error.code !== "ENOENT") {
        throw error
      }
    }

    // Create directory if it doesn't exist
    await mkdir(pageDir, { recursive: true })

    // Generate and write page.tsx
    const pageContent = generatePageContent(pageName, pageRoute, isSettingsPage)
    await writeFile(pageFilePath, pageContent, "utf-8")

    // Generate and write .layout.json (only for non-settings pages)
    if (!isSettingsPage) {
      const layout = generateDefaultLayout(pageName, pageRoute)
      const layoutContent = JSON.stringify(layout, null, 2)
      await writeFile(layoutFilePath, layoutContent, "utf-8")
    }

    return NextResponse.json({
      success: true,
      message: "Page created successfully",
      pageRoute,
      isSettingsPage,
    })
  } catch (error: unknown) {
    console.error("Error initializing page:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}


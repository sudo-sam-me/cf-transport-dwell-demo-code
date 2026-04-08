"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { useState, useEffect } from "react"
import { ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon, RotateCcw } from "lucide-react"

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
  SidebarHeaderRow,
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

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { 
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
  convertToRenderedItems,
} from "@/lib/sidebar-config-loader"
import type { SpacingConfig } from "@/config/layout-spacing"
import { DEFAULT_SPACING_CONFIG } from "@/config/layout-spacing"
import { 
  parseSpacingValue, 
  formatSpacingDisplay, 
  getSpacingPx,
  getValidPixelValues,
  getTailwindClassFromPx,
  getPixelValueIndex
} from "@/lib/spacing-utils"
import { Loader2, Save, Check } from "lucide-react"

// Sidebar component (same as other settings pages)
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
    (items?: { label: string; href?: string; badge?: string }[]): boolean => {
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
                      <SidebarMenuButton tooltip={item.label} isActive={itemActive || childActive}>
                        <item.icon />
                        <span>{item.label}</span>
                        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.label}>
                            <SidebarMenuSubButton asChild isActive={isPathActive(subItem.href)}>
                              <Link href={subItem.href || "#"}>
                                <span>{subItem.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                            {subItem.badge && <SidebarMenuBadge>{subItem.badge}</SidebarMenuBadge>}
                          </SidebarMenuSubItem>
                        ))}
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

export default function SettingsLayoutPage() {
  const [config, setConfig] = React.useState<{
    branding: { appName: string; logo?: string; tabTitle?: string }
    mainMenuItems: RenderedMenuItem[]
    sidebarSections: { groupLabel?: string; items: RenderedMenuItem[] }[]
    sidebarFooter: { showUpgradeCard: boolean; showPlaceholder: boolean }
  } | null>(null)
  const [loading, setLoading] = React.useState(true)

  const [spacingConfig, setSpacingConfig] = useState<SpacingConfig>(DEFAULT_SPACING_CONFIG)
  const [localSpacing, setLocalSpacing] = useState<SpacingConfig>(DEFAULT_SPACING_CONFIG)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  
  // Store pixel values for sliders
  const [pixelValues, setPixelValues] = useState({
    componentToTitle: 24,
    componentToFooter: 32,
    betweenComponents: 16,
    betweenColumns: 16,
  })
  
  const validPixelValues = getValidPixelValues()

  // Load sidebar config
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
        setLoading(false)
      })
  }, [])

  // Load spacing config
  useEffect(() => {
    fetch("/api/layout-spacing/read")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config) {
          setSpacingConfig(data.config)
          setLocalSpacing(data.config)
          // Convert Tailwind classes to pixel values for sliders
          setPixelValues({
            componentToTitle: getSpacingPx(data.config.componentToTitle),
            componentToFooter: getSpacingPx(data.config.componentToFooter),
            betweenComponents: getSpacingPx(data.config.betweenComponents),
            betweenColumns: getSpacingPx(data.config.betweenColumns),
          })
        }
      })
      .catch((err) => {
        console.error("Failed to load spacing config:", err)
      })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)

    try {
      // Convert pixel values to Tailwind classes
      const configToSave: SpacingConfig = {
        componentToTitle: getTailwindClassFromPx(pixelValues.componentToTitle, 'mt-'),
        componentToFooter: getTailwindClassFromPx(pixelValues.componentToFooter, 'mb-'),
        betweenComponents: getTailwindClassFromPx(pixelValues.betweenComponents, 'space-y-'),
        betweenColumns: getTailwindClassFromPx(pixelValues.betweenColumns, 'gap-'),
      }

      const response = await fetch("/api/layout-spacing/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: configToSave }),
      })

      const data = await response.json()
      if (data.success) {
        setSpacingConfig(configToSave)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
        // Trigger page refresh to apply changes immediately
        window.location.reload()
      } else {
        console.error("Failed to save spacing config:", data.error)
      }
    } catch (error) {
      console.error("Error saving spacing config:", error)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setLocalSpacing(DEFAULT_SPACING_CONFIG)
    setPixelValues({
      componentToTitle: getSpacingPx(DEFAULT_SPACING_CONFIG.componentToTitle),
      componentToFooter: getSpacingPx(DEFAULT_SPACING_CONFIG.componentToFooter),
      betweenComponents: getSpacingPx(DEFAULT_SPACING_CONFIG.betweenComponents),
      betweenColumns: getSpacingPx(DEFAULT_SPACING_CONFIG.betweenColumns),
    })
  }
  
  // Helper to update pixel value and convert to Tailwind
  const updatePixelValue = (key: keyof typeof pixelValues, value: number) => {
    setPixelValues(prev => ({ ...prev, [key]: value }))
    // Also update localSpacing for display
    const prefix = key === 'componentToTitle' ? 'mt-' : 
                   key === 'componentToFooter' ? 'mb-' :
                   key === 'betweenComponents' ? 'space-y-' : 'gap-'
    const tailwindClass = getTailwindClassFromPx(value, prefix)
    setLocalSpacing(prev => ({ ...prev, [key]: tailwindClass }))
  }

  if (loading || !config) {
    return <div>Loading...</div>
  }

  return (
    <div className="flex min-h-dvh w-full">
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarHeaderRow>
                <User00SidebarBranding 
                  href="#" 
                  logo={config.branding.logo}
                  appName={config.branding.appName}
                />
                <SidebarMenuItem>
                  <SidebarTrigger className="[&_svg]:!size-5" />
                </SidebarMenuItem>
              </SidebarHeaderRow>
              <SidebarMenuItem className="overflow-hidden px-2 transition-[max-height] duration-0 ease-in-out max-h-20 group-data-[state=collapsed]:max-h-0 group-data-[state=collapsed]:pointer-events-none">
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
            <SidebarFooter>
              <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4 min-h-[140px]">
                {/* Placeholder space */}
              </div>
            </SidebarFooter>
          )}
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 sm:px-6">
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
            <div className="w-full space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold">Layout Settings</h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Configure spacing between components, title, and footer
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleReset}
                    className="gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset to Defaults
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : saved ? (
                      <>
                        <Check className="h-4 w-4" />
                        Saved!
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Spacing Configuration</CardTitle>
                  <CardDescription>
                    Adjust spacing values using the sliders. Pixel values are automatically converted to Tailwind classes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="componentToTitle" className="text-base font-medium">
                          Component to Title Spacing
                        </Label>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono text-muted-foreground">
                            {getTailwindClassFromPx(pixelValues.componentToTitle, 'mt-')}
                          </span>
                          <span className="text-sm font-semibold min-w-[50px] text-right">
                            {pixelValues.componentToTitle}px
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        id="componentToTitle"
                        min="0"
                        max={validPixelValues.length - 1}
                        value={getPixelValueIndex(pixelValues.componentToTitle)}
                        onChange={(e) => {
                          const index = parseInt(e.target.value, 10)
                          updatePixelValue('componentToTitle', validPixelValues[index])
                        }}
                        className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="componentToFooter" className="text-base font-medium">
                          Component to Footer Spacing
                        </Label>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono text-muted-foreground">
                            {getTailwindClassFromPx(pixelValues.componentToFooter, 'mb-')}
                          </span>
                          <span className="text-sm font-semibold min-w-[50px] text-right">
                            {pixelValues.componentToFooter}px
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        id="componentToFooter"
                        min="0"
                        max={validPixelValues.length - 1}
                        value={getPixelValueIndex(pixelValues.componentToFooter)}
                        onChange={(e) => {
                          const index = parseInt(e.target.value, 10)
                          updatePixelValue('componentToFooter', validPixelValues[index])
                        }}
                        className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="betweenComponents" className="text-base font-medium">
                          Between Components (Rows) Spacing
                        </Label>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono text-muted-foreground">
                            {getTailwindClassFromPx(pixelValues.betweenComponents, 'space-y-')}
                          </span>
                          <span className="text-sm font-semibold min-w-[50px] text-right">
                            {pixelValues.betweenComponents}px
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        id="betweenComponents"
                        min="0"
                        max={validPixelValues.length - 1}
                        value={getPixelValueIndex(pixelValues.betweenComponents)}
                        onChange={(e) => {
                          const index = parseInt(e.target.value, 10)
                          updatePixelValue('betweenComponents', validPixelValues[index])
                        }}
                        className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="betweenColumns" className="text-base font-medium">
                          Between Columns Spacing
                        </Label>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono text-muted-foreground">
                            {getTailwindClassFromPx(pixelValues.betweenColumns, 'gap-')}
                          </span>
                          <span className="text-sm font-semibold min-w-[50px] text-right">
                            {pixelValues.betweenColumns}px
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        id="betweenColumns"
                        min="0"
                        max={validPixelValues.length - 1}
                        value={getPixelValueIndex(pixelValues.betweenColumns)}
                        onChange={(e) => {
                          const index = parseInt(e.target.value, 10)
                          updatePixelValue('betweenColumns', validPixelValues[index])
                        }}
                        className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>

          <footer>
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 max-lg:flex-col sm:px-6">
              <p className="text-muted-foreground text-center text-sm text-balance">
                {`©${new Date().getFullYear()}`}{" "}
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
    </div>
  )
}


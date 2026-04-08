"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { useState } from "react"
import {
  ActivityIcon,
  BellIcon,
  ChevronRightIcon,
  LanguagesIcon,
  SearchIcon,
} from "lucide-react"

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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { User00IconPicker } from "@/components/prosera/user00_icon-picker"
import { User00PageSelector } from "@/components/prosera/user00_page-selector"
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  ArrowUp, 
  ArrowDown, 
  Save,
  Loader2,
  X,
  ArrowLeft,
  RotateCcw,
  Upload,
  Image as ImageIcon,
} from "lucide-react"
import {
  type MenuSubItem,
  type MenuItemConfig,
  type SidebarConfig,
  type RenderedMenuItem,
  convertToRenderedItems,
  parseConfigFile,
} from "@/lib/sidebar-config-loader"
import { getErrorMessage } from "@/lib/error-utils"

// Sidebar component for rendering menu items with active highlighting and pathname-based open state
const SidebarGroupedMenuItems = ({ data, groupLabel }: { data: RenderedMenuItem[]; groupLabel?: string }) => {
  const pathname = usePathname()
  
  const isPathActive = React.useCallback(
    (href?: string) => {
      if (!href || href === "#" || href === "") return false

      const hrefPath = href.split("#")[0].trim()
      const currentPath = pathname.split("#")[0].trim()

      if (hrefPath === "/") {
        return currentPath === "/"
      }

      if (currentPath === hrefPath) {
        return true
      }

      if (currentPath.startsWith(hrefPath + "/")) {
        return true
      }

      return false
    },
    [pathname]
  )

  const hasActiveChild = React.useCallback(
    (items?: MenuSubItem[]) => {
      if (!items) return false
      return items.some((subItem) => isPathActive(subItem.href))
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
  }, [data, hasActiveChild, manualStates])
  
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
              // Item with submenu
              return (
                <Collapsible 
                  className="group/collapsible" 
                  key={item.label}
                  open={isOpen}
                  onOpenChange={(open) => {
                    // Check current child active state (may have changed since render)
                    const currentChildActive = hasActiveChild(item.items)
                    // Only save manual state if child is not active
                    // If child is active, we force it open, so don't save the manual state
                    if (!currentChildActive) {
                      setManualStates(prev => ({ ...prev, [item.label]: open }))
                    }
                  }}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton 
                        tooltip={item.label}
                        isActive={childActive && !isOpen} // Highlight parent if child is active but parent is collapsed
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
                                isActive={subItemActive} // Always highlight if active, regardless of parent state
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
              // Top-level item without submenu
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

// Note: getDefaultConfig and parseConfigFile are now imported from the shared utility

export default function SettingsMenuPage() {
  const router = useRouter()
  const [config, setConfig] = React.useState<SidebarConfig | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [showResetDialog, setShowResetDialog] = React.useState(false)
  const [pageRefreshKey, setPageRefreshKey] = React.useState(0) // Key to trigger page list refresh
  
  // Use ref to store latest config for saveConfigWithoutReload
  const configRef = React.useRef<SidebarConfig | null>(null)
  React.useEffect(() => {
    configRef.current = config
  }, [config])

  // Load config on mount
  React.useEffect(() => {
    fetch("/api/sidebar-config")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config) {
          console.log("Settings page: Loaded config:", {
            appName: data.config.appName,
            mainMenuItemsCount: data.config.mainMenuItems?.length || 0,
            sidebarSectionsCount: data.config.sidebarSections?.length || 0,
          })
          const parsed = parseConfigFile(data.config)
          setConfig(parsed)
        } else {
          console.warn("Settings page: Failed to load config, using defaults")
          const defaultConfig = parseConfigFile(null)
          setConfig(defaultConfig)
        }
        setLoading(false)
      })
      .catch((err) => {
        console.error("Settings page: Error loading config:", err)
        const defaultConfig = parseConfigFile(null)
        setConfig(defaultConfig)
        setLoading(false)
      })
  }, [])

// All parsing functions are now imported from @/lib/sidebar-config-loader
// Removed duplicate implementations to ensure consistent parsing


  // Save config without reloading (for auto-save after page creation)
  const saveConfigWithoutReload = async (): Promise<boolean> => {
    // Use ref to get the latest config (updated after state changes)
    const configToUse = configRef.current
    if (!configToUse) return false

    try {
      const response = await fetch("/api/sidebar-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: configToUse }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        let errorData
        try {
          errorData = JSON.parse(errorText)
        } catch {
          errorData = { error: errorText || `HTTP ${response.status}: ${response.statusText}` }
        }
        throw new Error(errorData.error || `Failed to save: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success) {
        // Update config state with the saved config
        setConfig(configToUse)
        // Refresh router cache without reloading page
        router.refresh()
        return true
      } else {
        throw new Error(data.error || "Failed to save configuration")
      }
    } catch (error: unknown) {
      const message = getErrorMessage(error)
      console.error("Save error:", message)
      return false
    }
  }

  const handleSave = async () => {
    if (!config) return

    setSaving(true)
    setError(null)

    try {
      console.log("Saving config:", {
        appName: config.appName,
        mainMenuItemsCount: config.mainMenuItems.length,
        sidebarSectionsCount: config.sidebarSections.length,
      })
      
      const response = await fetch("/api/sidebar-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        let errorData
        try {
          errorData = JSON.parse(errorText)
        } catch {
          errorData = { error: errorText || `HTTP ${response.status}: ${response.statusText}` }
        }
        throw new Error(errorData.error || `Failed to save: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (data.success) {
        // Update config state before reload to preserve logo
        setConfig(config)
        // Refresh router cache
        router.refresh()
        // Delay to ensure file system sync and Next.js picks up the file change
        // In development, Next.js should auto-reload on file changes
        setTimeout(() => {
          window.location.reload()
        }, 500)
      } else {
        throw new Error(data.error || "Failed to save configuration")
      }
    } catch (error: unknown) {
      const message = getErrorMessage(error)
      console.error("Save error:", message)
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    setSaving(true)
    setError(null)
    setShowResetDialog(false)

    try {
      // Get default config from shared utility
      const defaultConfig = parseConfigFile(null)
      const response = await fetch("/api/sidebar-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: defaultConfig }),
      })

      const data = await response.json()

      if (data.success) {
        setConfig(defaultConfig)
        router.refresh()
        window.location.reload()
      } else {
        setError(data.error || "Failed to reset")
      }
    } catch (error: unknown) {
      console.error("Reset error:", getErrorMessage(error))
      setError("Failed to reset configuration")
    } finally {
      setSaving(false)
    }
  }

  // Delete page files when menu item is deleted
  const handleDeletePage = async (pageRoute: string | undefined): Promise<boolean> => {
    if (!pageRoute || pageRoute === "/" || pageRoute.startsWith("/settings/")) {
      // Don't delete root page or settings pages
      return true
    }

    try {
      const response = await fetch("/api/page/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageRoute }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        console.warn("Failed to delete page files:", data.error)
        // Continue with menu item deletion even if page deletion fails
        return true
      }

      // Show warning if directory still has other files
      if (data.warning) {
        setError(data.warning)
        // Clear warning after 5 seconds
        setTimeout(() => {
          setError(null)
        }, 5000)
      }

      return true
    } catch (error: unknown) {
      console.error("Error deleting page:", getErrorMessage(error))
      // Continue with menu item deletion even if page deletion fails
      return true
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="size-8 animate-spin" />
      </div>
    )
  }

  if (!config) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p className="text-destructive">Failed to load configuration</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Convert config to renderable format for sidebar
  const renderedMainMenuItems = config ? convertToRenderedItems(config.mainMenuItems) : []
  const renderedSections = config ? config.sidebarSections.map(section => ({
    groupLabel: section.groupLabel,
    items: convertToRenderedItems(section.items),
  })) : []

  return (
    <div className="flex min-h-dvh w-full">
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarHeaderRow>
                <User00SidebarBranding 
                  href="/" 
                  className="gap-2.5 !bg-transparent [&>svg]:size-8 [&>a]:items-center"
                  logo={config?.logo}
                  appName={config?.appName}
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
            <SidebarGroupedMenuItems data={renderedMainMenuItems} />
            {renderedSections.map((section) => (
              <SidebarGroupedMenuItems
                key={section.groupLabel || "main"}
                data={section.items}
                groupLabel={section.groupLabel}
              />
            ))}
          </SidebarContent>

          <SidebarFooter className="[[data-state=collapsed]_&]:hidden">
            <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4 min-h-[140px]">
              {/* Placeholder space - replace this div content when ready */}
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 z-50 border-b">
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

          <main className="mx-auto size-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="icon" onClick={() => router.push("/")} title="Back to main page">
                    <ArrowLeft className="size-4" />
                  </Button>
                  <div>
                    <h1 className="text-3xl font-bold">Menu Settings</h1>
                    <p className="text-muted-foreground mt-1">
                      Configure your sidebar menu items, icons, and links. Changes are visible in real-time.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => setShowResetDialog(true)} disabled={saving || loading}>
                    <RotateCcw className="size-4 mr-2" />
                    Reset Menu
                  </Button>
                  <Button onClick={handleSave} disabled={saving || loading}>
                    {saving ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="size-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reset Menu to Default</DialogTitle>
                    <DialogDescription>
                      This will reset all menu items, sections, and branding to their default values. 
                      This action cannot be undone. Are you sure you want to continue?
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowResetDialog(false)}>
                      Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleReset} disabled={saving}>
                      {saving ? (
                        <>
                          <Loader2 className="size-4 animate-spin mr-2" />
                          Resetting...
                        </>
                      ) : (
                        <>
                          <RotateCcw className="size-4 mr-2" />
                          Reset Menu
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {error && (
                <Card className="border-destructive">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <p className="text-destructive">{error}</p>
                      <Button variant="ghost" size="icon" onClick={() => setError(null)}>
                        <X className="size-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Application Branding</CardTitle>
                  <CardDescription>Set the application name, browser tab title, and logo displayed in the sidebar</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <Label htmlFor="appName">App Name</Label>
                    <Input
                      id="appName"
                      value={config.appName}
                      onChange={(e) => setConfig({ ...config, appName: e.target.value })}
                      className="mt-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Name displayed in the sidebar header
                    </p>
                  </div>
                  
                  <div>
                    <Label htmlFor="tabTitle">Tab Title</Label>
                    <Input
                      id="tabTitle"
                      value={config.tabTitle || "Application Shell Demo"}
                      onChange={(e) => setConfig({ ...config, tabTitle: e.target.value })}
                      className="mt-2"
                      placeholder="Application Shell Demo"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Title displayed in the browser tab
                    </p>
                  </div>
                  
                  <div>
                    <Label>Logo</Label>
                    <div className="mt-2 space-y-4">
                      {config.logo ? (
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0">
                            <Image
                              src={config.logo.startsWith('/') ? config.logo : `/assets/logo/${config.logo}`}
                              alt="Logo preview"
                              width={64}
                              height={64}
                              className="w-16 h-16 object-contain border rounded-md bg-card p-2"
                            />
                          </div>
                          <div className="flex-1 space-y-2">
                            <p className="text-sm text-muted-foreground">
                              Logo preview (shown in sidebar header)
                            </p>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                onClick={async () => {
                                  const input = document.createElement('input')
                                  input.type = 'file'
                                  input.accept = 'image/png,image/jpeg,image/jpg,image/svg+xml,image/gif,image/webp'
                                  input.onchange = async (e) => {
                                    const file = (e.target as HTMLInputElement).files?.[0]
                                    if (file) {
                                      if (file.size > 2 * 1024 * 1024) {
                                        setError('Logo file size must be less than 2MB')
                                        return
                                      }
                                      const reader = new FileReader()
                                      reader.onload = async (event) => {
                                        const base64 = event.target?.result as string
                                  try {
                                    setSaving(true)
                                    const response = await fetch('/api/logo-upload', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ imageData: base64 }),
                                    })
                                    const data = await response.json()
                                    if (data.success) {
                                      setConfig({ ...config, logo: data.filename })
                                    } else {
                                      setError(data.error || 'Failed to upload logo')
                                    }
                                  } catch (error: unknown) {
                                    console.error("Logo upload error:", getErrorMessage(error))
                                    setError('Failed to upload logo')
                                  } finally {
                                          setSaving(false)
                                        }
                                      }
                                      reader.readAsDataURL(file)
                                    }
                                  }
                                  input.click()
                                }}
                              >
                                <Upload className="size-4 mr-2" />
                                Replace Logo
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                onClick={async () => {
                                  try {
                                    setSaving(true)
                                    const response = await fetch('/api/logo-upload', {
                                      method: 'DELETE',
                                    })
                                    const data = await response.json()
                                    if (data.success) {
                                      setConfig({ ...config, logo: undefined })
                                    } else {
                                      setError(data.error || 'Failed to delete logo')
                                    }
                                  } catch (error: unknown) {
                                    console.error("Logo delete error:", getErrorMessage(error))
                                    setError('Failed to delete logo')
                                  } finally {
                                    setSaving(false)
                                  }
                                }}
                              >
                                <Trash2 className="size-4 mr-2" />
                                Remove Logo
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center w-full border-2 border-dashed rounded-lg p-8 bg-muted/50">
                            <div className="text-center space-y-2">
                              <ImageIcon className="size-8 mx-auto text-muted-foreground" />
                              <p className="text-sm text-muted-foreground">
                                No logo uploaded. Default logo will be used.
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={async () => {
                              const input = document.createElement('input')
                              input.type = 'file'
                              input.accept = 'image/png,image/jpeg,image/jpg,image/svg+xml,image/gif,image/webp'
                              input.onchange = async (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0]
                                if (file) {
                                  if (file.size > 2 * 1024 * 1024) {
                                    setError('Logo file size must be less than 2MB')
                                    return
                                  }
                                  const reader = new FileReader()
                                  reader.onload = async (event) => {
                                    const base64 = event.target?.result as string
                                    try {
                                      setSaving(true)
                                      const response = await fetch('/api/logo-upload', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ imageData: base64 }),
                                      })
                                      const data = await response.json()
                                      if (data.success) {
                                        setConfig({ ...config, logo: data.filename })
                                      } else {
                                        setError(data.error || 'Failed to upload logo')
                                      }
                                    } catch (error: unknown) {
                                      console.error("Logo upload error:", getErrorMessage(error))
                                      setError('Failed to upload logo')
                                    } finally {
                                      setSaving(false)
                                    }
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }
                              input.click()
                            }}
                          >
                            <Upload className="size-4 mr-2" />
                            Upload Logo
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Supported formats: PNG, JPG, SVG, GIF, WEBP. Max size: 2MB
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <Label>Favicon</Label>
                    <div className="mt-2 space-y-4">
                      {config.favicon ? (
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0">
                            <Image
                              src={config.favicon.startsWith('/') ? config.favicon : `/${config.favicon}`}
                              alt="Favicon preview"
                              width={32}
                              height={32}
                              className="w-8 h-8 object-contain border rounded-md bg-card p-1"
                            />
                          </div>
                          <div className="flex-1 space-y-2">
                            <p className="text-sm text-muted-foreground">
                              Favicon preview (shown in browser tab)
                            </p>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                onClick={async () => {
                                  const input = document.createElement('input')
                                  input.type = 'file'
                                  input.accept = 'image/png,image/jpeg,image/jpg,image/svg+xml,image/gif,image/webp,image/x-icon,image/vnd.microsoft.icon'
                                  input.onchange = async (e) => {
                                    const file = (e.target as HTMLInputElement).files?.[0]
                                    if (file) {
                                      if (file.size > 2 * 1024 * 1024) {
                                        setError('Favicon file size must be less than 2MB')
                                        return
                                      }
                                      const reader = new FileReader()
                                      reader.onload = async (event) => {
                                        const base64 = event.target?.result as string
                                        try {
                                          setSaving(true)
                                          const response = await fetch('/api/favicon-upload', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ imageData: base64 }),
                                          })
                                          const data = await response.json()
                                          if (data.success) {
                                            setConfig({ ...config, favicon: data.filename })
                                          } else {
                                            setError(data.error || 'Failed to upload favicon')
                                          }
                                  } catch (error: unknown) {
                                    console.error("Favicon upload error:", getErrorMessage(error))
                                    setError('Failed to upload favicon')
                                  } finally {
                                          setSaving(false)
                                        }
                                      }
                                      reader.readAsDataURL(file)
                                    }
                                  }
                                  input.click()
                                }}
                              >
                                <Upload className="size-4 mr-2" />
                                Replace Favicon
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                onClick={async () => {
                                  try {
                                    setSaving(true)
                                    const response = await fetch('/api/favicon-upload', {
                                      method: 'DELETE',
                                    })
                                    const data = await response.json()
                                    if (data.success) {
                                      setConfig({ ...config, favicon: undefined })
                                    } else {
                                      setError(data.error || 'Failed to delete favicon')
                                    }
                                  } catch (error: unknown) {
                                    console.error("Favicon delete error:", getErrorMessage(error))
                                    setError('Failed to delete favicon')
                                  } finally {
                                    setSaving(false)
                                  }
                                }}
                              >
                                <Trash2 className="size-4 mr-2" />
                                Remove Favicon
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center w-full border-2 border-dashed rounded-lg p-8 bg-muted/50">
                            <div className="text-center space-y-2">
                              <ImageIcon className="size-8 mx-auto text-muted-foreground" />
                              <p className="text-sm text-muted-foreground">
                                No favicon uploaded. Default favicon will be used.
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={async () => {
                              const input = document.createElement('input')
                              input.type = 'file'
                              input.accept = 'image/png,image/jpeg,image/jpg,image/svg+xml,image/gif,image/webp,image/x-icon,image/vnd.microsoft.icon'
                              input.onchange = async (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0]
                                if (file) {
                                  if (file.size > 2 * 1024 * 1024) {
                                    setError('Favicon file size must be less than 2MB')
                                    return
                                  }
                                  const reader = new FileReader()
                                  reader.onload = async (event) => {
                                    const base64 = event.target?.result as string
                                    try {
                                      setSaving(true)
                                      const response = await fetch('/api/favicon-upload', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ imageData: base64 }),
                                      })
                                      const data = await response.json()
                                      if (data.success) {
                                        setConfig({ ...config, favicon: data.filename })
                                      } else {
                                        setError(data.error || 'Failed to upload favicon')
                                      }
                                    } catch (error: unknown) {
                                      console.error("Favicon upload error:", getErrorMessage(error))
                                      setError('Failed to upload favicon')
                                    } finally {
                                      setSaving(false)
                                    }
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }
                              input.click()
                            }}
                          >
                            <Upload className="size-4 mr-2" />
                            Upload Favicon
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Supported formats: ICO, PNG, JPG, SVG, GIF, WEBP. Max size: 2MB
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Main Menu Items</CardTitle>
                  <CardDescription>Items shown at the top of the sidebar (no group label)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {config.mainMenuItems.map((item, index) => (
                    <MenuItemEditor
                      key={`main-menu-${index}`}
                      item={item}
                      pageRefreshKey={pageRefreshKey}
                      onUpdate={(updated) => {
                        setConfig((prevConfig) => {
                          if (!prevConfig) return prevConfig
                          const newItems = [...prevConfig.mainMenuItems]
                          newItems[index] = updated
                          return { ...prevConfig, mainMenuItems: newItems }
                        })
                      }}
                      onDelete={async () => {
                        // Delete page files if item has a route
                        if (item.href) {
                          await handleDeletePage(item.href)
                        }
                        // Remove from config
                        const newItems = config.mainMenuItems.filter((_, i) => i !== index)
                        const updatedConfig = { ...config, mainMenuItems: newItems }
                        setConfig(updatedConfig)
                        // Persist to JSON file
                        configRef.current = updatedConfig
                        await saveConfigWithoutReload()
                      }}
                      onMoveUp={index > 0 ? () => {
                        const newItems = [...config.mainMenuItems]
                        ;[newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]]
                        setConfig({ ...config, mainMenuItems: newItems })
                      } : undefined}
                      onMoveDown={index < config.mainMenuItems.length - 1 ? () => {
                        const newItems = [...config.mainMenuItems]
                        ;[newItems[index], newItems[index + 1]] = [newItems[index + 1], newItems[index]]
                        setConfig({ ...config, mainMenuItems: newItems })
                      } : undefined}
                      onSaveConfig={saveConfigWithoutReload}
                      onPageCreated={() => setPageRefreshKey(prev => prev + 1)}
                      clearError={() => setError(null)}
                    />
                  ))}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setConfig({
                        ...config,
                        mainMenuItems: [
                          ...config.mainMenuItems,
                          { icon: "LayoutDashboard", label: "New Item", href: undefined },
                        ],
                      })
                    }}
                  >
                    <Plus className="size-4 mr-2" />
                    Add Menu Item
                  </Button>
                </CardContent>
              </Card>

              {config.sidebarSections.map((section, sectionIndex) => {
                const isSettingsSection = section.groupLabel === "Settings"
                return (
                  <Card key={sectionIndex}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>Section: {section.groupLabel || "Untitled"}</CardTitle>
                          <CardDescription>
                            {isSettingsSection 
                              ? "Group of menu items with a label (Settings section cannot be deleted)" 
                              : "Group of menu items with a label"}
                          </CardDescription>
                        </div>
                        {!isSettingsSection && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              const newSections = config.sidebarSections.filter((_, i) => i !== sectionIndex)
                              setConfig({ ...config, sidebarSections: newSections })
                            }}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label>Group Label</Label>
                        <Input
                          value={section.groupLabel || ""}
                          onChange={(e) => {
                            const newSections = [...config.sidebarSections]
                            newSections[sectionIndex] = { ...section, groupLabel: e.target.value }
                            setConfig({ ...config, sidebarSections: newSections })
                          }}
                          className="mt-2"
                          placeholder="Section name"
                        />
                      </div>
                      <Separator />
                      {section.items.map((item, itemIndex) => {
                        const isSettings = item.label === "Settings" && item.items && item.items.length > 0
                        // Get current Settings items from config (may or may not include Export)
                        const currentSettingsItems = isSettings ? item.items : []
                        
                        return (
                          <MenuItemEditor
                            key={`section-${sectionIndex}-item-${itemIndex}`}
                            item={item}
                            isPermanent={isSettings}
                            pageRefreshKey={pageRefreshKey}
                            onUpdate={(updated) => {
                              setConfig((prevConfig) => {
                                if (!prevConfig) return prevConfig
                                if (isSettings) {
                                  // Preserve existing Settings submenu items (Menu, and Export if it exists in config)
                                  const currentSettingsItems = prevConfig.sidebarSections
                                    .find(s => s.groupLabel === "Settings")
                                    ?.items.find(i => i.label === "Settings")?.items || []
                                  const menuItem = currentSettingsItems.find((sub) => sub.label === "Menu")
                                  const exportItem = currentSettingsItems.find((sub) => sub.label === "Export")
                                  
                                  const newSections = [...prevConfig.sidebarSections]
                                  const preservedItems = [
                                    menuItem || { label: "Menu", href: "/settings/menu" },
                                    ...(exportItem ? [exportItem] : []), // Include Export if it exists in current config
                                  ]
                                  
                                  newSections[sectionIndex].items[itemIndex] = {
                                    ...updated,
                                    label: "Settings",
                                    icon: "Settings",
                                    items: preservedItems,
                                  }
                                  return { ...prevConfig, sidebarSections: newSections }
                                } else {
                                  const newSections = [...prevConfig.sidebarSections]
                                  newSections[sectionIndex].items[itemIndex] = updated
                                  return { ...prevConfig, sidebarSections: newSections }
                                }
                              })
                            }}
                            onDelete={isSettings ? undefined : async () => {
                              // Delete page files if item has a route
                              if (item.href) {
                                await handleDeletePage(item.href)
                              }
                              // Remove from config
                              const newSections = [...config.sidebarSections]
                              newSections[sectionIndex].items = newSections[sectionIndex].items.filter(
                                (_, i) => i !== itemIndex
                              )
                              const updatedConfig = { ...config, sidebarSections: newSections }
                              setConfig(updatedConfig)
                              // Persist to JSON file
                              configRef.current = updatedConfig
                              await saveConfigWithoutReload()
                            }}
                            onMoveUp={itemIndex > 0 ? () => {
                              const newSections = [...config.sidebarSections]
                              const items = newSections[sectionIndex].items
                              ;[items[itemIndex - 1], items[itemIndex]] = [items[itemIndex], items[itemIndex - 1]]
                              setConfig({ ...config, sidebarSections: newSections })
                            } : undefined}
                            onMoveDown={itemIndex < section.items.length - 1 ? () => {
                              const newSections = [...config.sidebarSections]
                              const items = newSections[sectionIndex].items
                              ;[items[itemIndex], items[itemIndex + 1]] = [items[itemIndex + 1], items[itemIndex]]
                              setConfig({ ...config, sidebarSections: newSections })
                            } : undefined}
                            onSaveConfig={saveConfigWithoutReload}
                            onPageCreated={() => setPageRefreshKey(prev => prev + 1)}
                            clearError={() => setError(null)}
                          />
                        )
                      })}
                      <Button
                        variant="outline"
                        onClick={() => {
                          const newSections = [...config.sidebarSections]
                          newSections[sectionIndex].items.push({
                            icon: "LayoutDashboard",
                            label: "New Item",
                            href: undefined,
                          })
                          setConfig({ ...config, sidebarSections: newSections })
                        }}
                      >
                        <Plus className="size-4 mr-2" />
                        Add Item to Section
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}

              <Button
                variant="outline"
                onClick={() => {
                  if (!config) return
                  setConfig({
                    ...config,
                    sidebarSections: [
                      ...config.sidebarSections,
                      { groupLabel: "New Section", items: [] },
                    ],
                  })
                }}
              >
                <Plus className="size-4 mr-2" />
                Add New Section
              </Button>
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  )
}

function MenuItemEditor({
  item,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  isPermanent = false,
  onSaveConfig,
  onPageCreated,
  pageRefreshKey,
  clearError,
}: {
  item: MenuItemConfig
  onUpdate: (item: MenuItemConfig) => void
  onDelete?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  isPermanent?: boolean
  onSaveConfig?: () => Promise<boolean>
  onPageCreated?: () => void
  pageRefreshKey?: number
  clearError?: () => void
}) {
  const [hasSubmenus, setHasSubmenus] = React.useState(!!item.items && item.items.length > 0)
  const [showCreatePageDialog, setShowCreatePageDialog] = React.useState(false)
  const [newPageName, setNewPageName] = React.useState(item.label || "")
  const [newPageRoute, setNewPageRoute] = React.useState("")
  const [creatingPage, setCreatingPage] = React.useState(false)
  const [createPageError, setCreatePageError] = React.useState<string | null>(null)
  const [pendingSubmenuIndex, setPendingSubmenuIndex] = React.useState<number | null>(null)
  const [routeWarning, setRouteWarning] = React.useState<string | null>(null)
  const [isRouteManuallyEdited, setIsRouteManuallyEdited] = React.useState(false)

  // Generate route from page name
  const generateRouteFromName = React.useCallback((name: string): string => {
    if (!name || !name.trim()) return ""
    return "/" + name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "") // Remove special characters except spaces and hyphens
      .replace(/\s+/g, "-") // Replace spaces with hyphens
      .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
      .replace(/^-|-$/g, "") // Remove leading/trailing hyphens
  }, [])

  // Compute auto-generated route from label (when href is not set)
  const autoGeneratedRoute = React.useMemo(() => {
    if (item.href) return null // Only show auto-generated route when href is not set
    return generateRouteFromName(item.label || "")
  }, [item.label, item.href, generateRouteFromName])

  // Sync local state when item prop changes (e.g., after page creation)
  React.useEffect(() => {
    setHasSubmenus(!!item.items && item.items.length > 0)
    setNewPageName(item.label || "")
  }, [item])

  // Auto-generate route when dialog opens or page name changes (route is read-only in dialog)
  React.useEffect(() => {
    if (showCreatePageDialog && newPageName.trim()) {
      const generatedRoute = generateRouteFromName(newPageName)
      if (generatedRoute !== newPageRoute) {
        setNewPageRoute(generatedRoute)
        setRouteWarning(null)
      }
    }
  }, [newPageName, showCreatePageDialog, generateRouteFromName, newPageRoute])

  // Validate and auto-fix route
  const validateAndFixRoute = React.useCallback((route: string): { fixed: string; warning: string | null } => {
    let fixed = route.trim()
    let warning: string | null = null

    // Ensure it starts with /
    if (!fixed.startsWith("/")) {
      fixed = "/" + fixed
    }

    // Remove leading slash temporarily for processing
    const withoutSlash = fixed.slice(1)
    
    // Check if route has multiple words without hyphens
    // Split by existing hyphens and check each part
    const parts = withoutSlash.split("-")
    const hasMultipleWords = parts.some(part => part.length > 0 && /[A-Z]/.test(part)) || 
                            withoutSlash.includes(" ") ||
                            (withoutSlash.length > 0 && !withoutSlash.includes("-") && withoutSlash.split(/(?=[A-Z])/).length > 1)

    // Auto-fix: replace spaces with hyphens, handle camelCase
    let processed = withoutSlash
      .replace(/\s+/g, "-") // Replace spaces with hyphens
      .replace(/([a-z])([A-Z])/g, "$1-$2") // Add hyphen before capital letters (camelCase)
      .toLowerCase() // Convert to lowercase
      .replace(/[^a-z0-9-]/g, "") // Remove special characters except hyphens
      .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
      .replace(/^-|-$/g, "") // Remove leading/trailing hyphens

    const newFixed = "/" + processed

    // Check if we made changes
    if (newFixed !== route && route.length > 1) {
      warning = `Route updated to use hyphens: ${newFixed}`
      fixed = newFixed
    }

    return { fixed, warning }
  }, [])

  return (
    <div className="border rounded-lg p-4 space-y-4">
      <div className="flex items-start gap-2">
        <div className="flex items-center gap-1 pt-2">
          <GripVertical className="size-4 text-muted-foreground" />
          {onMoveUp && (
            <Button variant="ghost" size="icon" onClick={onMoveUp}>
              <ArrowUp className="size-4" />
            </Button>
          )}
          {onMoveDown && (
            <Button variant="ghost" size="icon" onClick={onMoveDown}>
              <ArrowDown className="size-4" />
            </Button>
          )}
        </div>
        <div className="flex-1 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Icon</Label>
              <User00IconPicker
                value={item.icon}
                onSelect={(icon) => onUpdate({ ...item, icon })}
              />
            </div>
            <div className="space-y-2">
              <Label>Label</Label>
              <Input
                value={item.label}
                onChange={(e) => onUpdate({ ...item, label: e.target.value })}
                disabled={isPermanent}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`submenu-${item.label}`}
              checked={hasSubmenus}
              onChange={(e) => {
                setHasSubmenus(e.target.checked)
                if (e.target.checked && !item.items) {
                  onUpdate({ ...item, items: [], href: undefined })
                } else if (!e.target.checked) {
                  onUpdate({ ...item, items: undefined, href: undefined })
                }
              }}
              className="rounded"
              disabled={isPermanent}
            />
            <Label htmlFor={`submenu-${item.label}`} className="cursor-pointer">
              Has submenus
            </Label>
          </div>

          {hasSubmenus ? (
            <div className="space-y-2">
              <Label>Submenu Items</Label>
              {item.items?.map((subItem, subIndex) => (
                <div key={subIndex} className="flex gap-2 items-center">
                  <Input
                    value={subItem.label}
                    onChange={(e) => {
                      const newItems = [...(item.items || [])]
                      newItems[subIndex] = { ...subItem, label: e.target.value }
                      onUpdate({ ...item, items: newItems })
                    }}
                    placeholder="Submenu label"
                    className="min-w-[200px] flex-1"
                    disabled={isPermanent}
                  />
                  <div className="min-w-[200px] flex-1 flex gap-2">
                    <User00PageSelector
                      value={subItem.href}
                      onSelect={(href) => {
                        const newItems = [...(item.items || [])]
                        newItems[subIndex] = { ...subItem, href }
                        onUpdate({ ...item, items: newItems })
                      }}
                      placeholder={subItem.href ? "Select page" : "Create new"}
                      disabled={isPermanent || !subItem.href || subItem.href === ""}
                      refreshKey={pageRefreshKey}
                    />
                    {!isPermanent && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          setNewPageName(subItem.label || "")
                          setNewPageRoute("")
                          setCreatePageError(null)
                          setRouteWarning(null)
                          setIsRouteManuallyEdited(false)
                          setPendingSubmenuIndex(subIndex)
                          setShowCreatePageDialog(true)
                        }}
                        title="Create new page"
                      >
                        <Plus className="size-4" />
                      </Button>
                    )}
                  </div>
                  <Input
                    value={subItem.badge || ""}
                    onChange={(e) => {
                      const newItems = [...(item.items || [])]
                      newItems[subIndex] = { ...subItem, badge: e.target.value || undefined }
                      onUpdate({ ...item, items: newItems })
                    }}
                    placeholder="Badge"
                    className="w-24"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      // Delete page files if submenu item has a route
                      if (subItem.href) {
                        try {
                          const response = await fetch("/api/page/delete", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ pageRoute: subItem.href }),
                          })
                          const data = await response.json()
                          if (!response.ok || !data.success) {
                            console.warn("Failed to delete page files:", data.error)
                          }
                        } catch (error: unknown) {
                          console.error("Error deleting page:", getErrorMessage(error))
                        }
                      }
                      // Remove from config
                      const newItems = item.items?.filter((_, i) => i !== subIndex) || []
                      onUpdate({ ...item, items: newItems })
                    }}
                    disabled={isPermanent}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {!isPermanent && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const newItems = [...(item.items || []), { label: "New Submenu", href: "#" }]
                    onUpdate({ ...item, items: newItems })
                  }}
                >
                  <Plus className="size-4 mr-2" />
                  Add Submenu Item
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Page Link</Label>
                  {item.href ? (
                    <User00PageSelector
                      value={item.href}
                      onSelect={(href) => onUpdate({ ...item, href })}
                      placeholder="Select page"
                      disabled={isPermanent}
                      refreshKey={pageRefreshKey}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <Input
                        value={autoGeneratedRoute || ""}
                        readOnly
                        disabled
                        className="bg-muted cursor-not-allowed"
                        placeholder="Auto-generated from label"
                      />
                      <span className="text-xs text-muted-foreground whitespace-nowrap">(auto-generated)</span>
                    </div>
                  )}
                  {!isPermanent && !item.href && (
                    <p className="text-xs text-muted-foreground">Route will be created when you click "Create New Page"</p>
                  )}
                  {isPermanent && (
                    <p className="text-xs text-muted-foreground">Link is fixed for this item</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Badge (optional)</Label>
                  <Input
                    value={item.badge || ""}
                    onChange={(e) => onUpdate({ ...item, badge: e.target.value || undefined })}
                    placeholder="e.g., 5, New"
                  />
                </div>
              </div>
              {!isPermanent && (
                <div className="space-y-2">
                  <Label>Create New Page</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const label = item.label || ""
                      setNewPageName(label)
                      // Auto-generate route from label
                      const generatedRoute = generateRouteFromName(label)
                      setNewPageRoute(generatedRoute)
                      setCreatePageError(null)
                      setRouteWarning(null)
                      setIsRouteManuallyEdited(false)
                      setShowCreatePageDialog(true)
                    }}
                    className="w-full"
                  >
                    <Plus className="size-4 mr-2" />
                    Create New Page
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Create a new page and automatically link it to this menu item
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            {!isPermanent && onDelete && (
              <Button variant="ghost" size="icon" onClick={onDelete}>
                <Trash2 className="size-4" />
              </Button>
            )}
            {isPermanent && (
              <span className="text-xs text-muted-foreground italic">Permanent item - cannot be deleted</span>
            )}
          </div>
        </div>
      </div>

      {/* Create Page Dialog */}
      <Dialog open={showCreatePageDialog} onOpenChange={setShowCreatePageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
            <DialogDescription>
              Create a new page and automatically link it to this menu item. The page will be created with a default layout.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pageName">Page Name</Label>
              <Input
                id="pageName"
                value={newPageName}
                onChange={(e) => setNewPageName(e.target.value)}
                placeholder="e.g., Dashboard"
              />
              <p className="text-xs text-muted-foreground">
                Display name for the page (can be different from menu label)
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pageRoute">Page Route</Label>
              <Input
                id="pageRoute"
                value={newPageRoute}
                readOnly
                disabled
                className="bg-muted cursor-not-allowed"
                placeholder="Auto-generated from page name"
              />
              <p className="text-xs text-muted-foreground">
                URL path for the page (auto-generated from page name, not editable)
              </p>
            </div>
            {createPageError && (
              <div className="rounded-md bg-destructive/10 p-3">
                <p className="text-sm text-destructive">{createPageError}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreatePageDialog(false)
                setCreatePageError(null)
                setRouteWarning(null)
                setPendingSubmenuIndex(null)
                setIsRouteManuallyEdited(false)
              }}
              disabled={creatingPage}
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!newPageName.trim()) {
                  setCreatePageError("Page name is required")
                  return
                }
                if (!newPageRoute.trim()) {
                  setCreatePageError("Page route is required")
                  return
                }

                // Validate and auto-fix route before creating
                const validation = validateAndFixRoute(newPageRoute)
                const finalRoute = validation.fixed

                if (validation.warning) {
                  setNewPageRoute(finalRoute)
                  setRouteWarning(validation.warning)
                  // Continue with creation after showing warning
                }

                if (!finalRoute.startsWith("/")) {
                  setCreatePageError("Page route must start with /")
                  return
                }

                setCreatingPage(true)
                setCreatePageError(null)

                try {
                  const response = await fetch("/api/page/initialize", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      pageName: newPageName.trim(),
                      pageRoute: finalRoute,
                    }),
                  })

                  const data = await response.json()

                  if (!response.ok || !data.success) {
                    throw new Error(data.error || "Failed to create page")
                  }

                  // Update the menu item or submenu item with the new route
                  if (pendingSubmenuIndex !== null) {
                    // Update submenu item
                    const newItems = [...(item.items || [])]
                    newItems[pendingSubmenuIndex] = { ...newItems[pendingSubmenuIndex], href: finalRoute }
                    onUpdate({ ...item, items: newItems })
                    setPendingSubmenuIndex(null)
                  } else {
                    // Update main menu item
                    onUpdate({ ...item, href: finalRoute })
                  }

                  // Auto-save the config after page creation
                  // Use a small delay to ensure React state update has been processed
                  if (onSaveConfig) {
                    await new Promise(resolve => setTimeout(resolve, 100))
                    const saveSuccess = await onSaveConfig()
                    
                    if (!saveSuccess) {
                      // Page created but save failed - show notification
                      setCreatePageError("Page created successfully, but failed to save menu configuration. Please click 'Save Changes' to persist the menu item.")
                      // Keep dialog open so user can see the error
                      setCreatingPage(false)
                      return
                    }
                  }

                  // Trigger page list refresh
                  if (onPageCreated) {
                    onPageCreated()
                  }

                  // Close dialog and reset state
                  setShowCreatePageDialog(false)
                  setNewPageRoute("")
                  setCreatePageError(null)
                  setRouteWarning(null)
                  setIsRouteManuallyEdited(false)
                  setCreatingPage(false)

                  // Clear any existing banner error
                  clearError?.()
                  // Could use a toast here, but for now we'll just clear any errors
                } catch (error: unknown) {
                  console.error("Error creating page:", error)
                  const errorMessage = getErrorMessage(error)
                  setCreatePageError(errorMessage)
                  
                  // Check if page was created but something else failed
                  // If it's a page creation error, show it in the dialog
                  // If it's a save error, we'll handle it above
                  setCreatingPage(false)
                }
              }}
              disabled={creatingPage || !newPageName.trim() || !newPageRoute.trim()}
            >
              {creatingPage ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="size-4 mr-2" />
                  Create Page
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon } from "lucide-react"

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
import { Progress } from "@/components/ui/progress"

import LanguageDropdown from "@/components/builder/dropdown-language"
import ActivityDialog from "@/components/builder/dialog-activity"
import NotificationDropdown from "@/components/builder/dropdown-notification"
import ProfileDropdown from "@/components/builder/dropdown-profile"
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Loader2, CheckCircle2, AlertCircle, FolderTree, Save, Bookmark, BookmarkCheck, Trash2, Edit2, Check, X } from "lucide-react"
import { type FolderItem } from "@/components/prosera/user00_folder-tree-selector"
import { User00IncludedExcludedTree } from "@/components/prosera/user00_included-excluded-tree"
import {
  convertToRenderedItems,
  type MenuSubItem,
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
} from "@/lib/sidebar-config-loader"

const findItemByPath = (items: FolderItem[], targetPath: string): FolderItem | null => {
  for (const item of items) {
    if (item.path === targetPath) {
      return item
    }
    if (item.children) {
      const found = findItemByPath(item.children, targetPath)
      if (found) return found
    }
  }
  return null
}

const getAllChildPaths = (items: FolderItem[], parentPath: string): string[] => {
  const childPaths: string[] = []

  const findParent = (items: FolderItem[]): FolderItem | null => {
    for (const item of items) {
      if (item.path === parentPath) return item
      if (item.children) {
        const found = findParent(item.children)
        if (found) return found
      }
    }
    return null
  }

  const collectChildren = (item: FolderItem) => {
    if (!item.children) return
    item.children.forEach((child) => {
      childPaths.push(child.path)
      collectChildren(child)
    })
  }

  const parentItem = findParent(items)
  if (parentItem) {
    collectChildren(parentItem)
  }

  return childPaths
}

/** Collect every path in the folder tree (files and directories). */
function getAllPathsFromTree(items: FolderItem[]): Set<string> {
  const paths = new Set<string>()
  function walk(items: FolderItem[]) {
    for (const item of items) {
      paths.add(item.path)
      if (item.children?.length) walk(item.children)
    }
  }
  walk(items)
  return paths
}

// Sidebar component for rendering menu items with active highlighting and pathname-based open state
const SidebarGroupedMenuItems = ({ data, groupLabel }: { data: RenderedMenuItem[]; groupLabel?: string }) => {
  const pathname = usePathname()
  
  const isPathActive = React.useCallback((href?: string) => {
    if (!href || href === "#" || href === "") return false
    const hrefPath = href.split("#")[0].trim()
    const currentPath = pathname.split("#")[0].trim()
    if (hrefPath === "/") return currentPath === "/"
    if (currentPath === hrefPath) return true
    if (currentPath.startsWith(hrefPath + "/")) return true
    return false
  }, [pathname])
  
  const hasActiveChild = React.useCallback((items?: MenuSubItem[]) => {
    if (!items) return false
    return items.some(subItem => isPathActive(subItem.href))
  }, [isPathActive])
  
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
              return (
                <Collapsible 
                  className="group/collapsible" 
                  key={item.label}
                  open={isOpen}
                  onOpenChange={(open) => {
                    if (!hasActiveChild(item.items)) {
                      setManualStates(prev => ({ ...prev, [item.label]: open }))
                    }
                  }}
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton tooltip={item.label} isActive={childActive && !isOpen}>
                        <item.icon />
                        <span>{item.label}</span>
                        <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem: MenuSubItem) => {
                          const subItemActive = isPathActive(subItem.href)
                          return (
                            <SidebarMenuSubItem key={subItem.label}>
                              <SidebarMenuSubButton className="justify-between" asChild isActive={subItemActive}>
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


export default function SettingsSnapshotPage() {
  const router = useRouter()
  const [snapshotPath, setSnapshotPath] = React.useState<string>("snapshots")
  const [folderStructure, setFolderStructure] = React.useState<FolderItem[]>([])
  const [selectedPaths, setSelectedPaths] = React.useState<Set<string>>(new Set(["src"]))
  const [loading, setLoading] = React.useState(true)
  const [creating, setCreating] = React.useState(false)
  const [result, setResult] = React.useState<{ success: boolean; message?: string; error?: string; snapshotName?: string; filesCopied?: number; pathsRemovedCount?: number } | null>(null)
  const [latestSnapshot, setLatestSnapshot] = React.useState<{ name: string; created: string; modified: string; parsedDate: string | null } | null>(null)
  const [presets, setPresets] = React.useState<Array<{ id: string; name: string; paths: string[] }>>([])
  const [presetName, setPresetName] = React.useState<string>("")
  const [selectedPreset, setSelectedPreset] = React.useState<string | null>(null)
  const [editingPresetId, setEditingPresetId] = React.useState<string | null>(null)
  const [editingPresetName, setEditingPresetName] = React.useState<string>("")
  const [sidebarConfig, setSidebarConfig] = React.useState<{
    branding: { appName: string; logo?: string; tabTitle?: string }
    mainMenuItems: RenderedMenuItem[]
    sidebarSections: { groupLabel?: string; items: RenderedMenuItem[] }[]
    sidebarFooter: { showUpgradeCard: boolean; showPlaceholder: boolean; upgradeCard?: any }
  } | null>(null)

  // Load sidebar config from API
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
        
        setSidebarConfig({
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
      })
      .catch((err) => {
        console.error("Failed to load sidebar config:", err)
      })
  }, [])

  // Load snapshot path from localStorage and folder structure on mount
  React.useEffect(() => {
    const storedPath = localStorage.getItem("snapshot-storage-path")
    if (storedPath) {
      setSnapshotPath(storedPath)
    }

    // Load folder structure
    fetch("/api/snapshot/folders")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setFolderStructure(data.structure || [])
          // Default select src if it exists, and all its children
          const srcItem = findItemByPath(data.structure || [], "src")
          if (srcItem) {
            const allSrcPaths = new Set(["src"])
            const childPaths = getAllChildPaths(data.structure || [], "src")
            childPaths.forEach((path) => allSrcPaths.add(path))
            setSelectedPaths(allSrcPaths)
          }
        }
        setLoading(false)
      })
      .catch((err) => {
        console.error("Error loading folder structure:", err)
        setLoading(false)
      })

    // Load latest snapshot info
    const loadLatestSnapshot = () => {
      const currentPath = storedPath || "snapshots"
      fetch(`/api/snapshot/latest?path=${encodeURIComponent(currentPath)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.latestSnapshot) {
            setLatestSnapshot(data.latestSnapshot)
          }
        })
        .catch((err) => {
          console.error("Error loading latest snapshot:", err)
        })
    }
    
    loadLatestSnapshot()

    // Load presets from localStorage
    const storedPresets = localStorage.getItem("snapshot-presets")
    if (storedPresets) {
      try {
        setPresets(JSON.parse(storedPresets))
      } catch (err) {
        console.error("Error loading presets:", err)
      }
    }
  }, [])

  // Same logic as export preview: toggle path and all children. Checked = included, unchecked = excluded.
  const handleToggleIncluded = (path: string, included: boolean) => {
    const newSelected = new Set(selectedPaths)
    const childPaths = getAllChildPaths(folderStructure, path)
    if (included) {
      newSelected.add(path)
      childPaths.forEach((p) => newSelected.add(p))
    } else {
      newSelected.delete(path)
      childPaths.forEach((p) => newSelected.delete(p))
    }
    setSelectedPaths(newSelected)
    setSelectedPreset(null)
  }

  const handleSavePath = () => {
    localStorage.setItem("snapshot-storage-path", snapshotPath)
    alert("Snapshot path saved successfully!")
  }

  const handleSavePreset = () => {
    if (!presetName.trim()) {
      alert("Please enter a preset name")
      return
    }
    if (selectedPaths.size === 0) {
      alert("Please select at least one folder or file to save as preset")
      return
    }

    const newPreset = {
      id: Date.now().toString(),
      name: presetName.trim(),
      paths: Array.from(selectedPaths),
    }

    const updatedPresets = [...presets, newPreset]
    setPresets(updatedPresets)
    localStorage.setItem("snapshot-presets", JSON.stringify(updatedPresets))
    setPresetName("")
    alert(`Preset "${newPreset.name}" saved successfully!`)
  }

  const handleLoadPreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId)
    if (preset) {
      setSelectedPaths(new Set(preset.paths))
      setSelectedPreset(presetId)
      alert(`Preset "${preset.name}" loaded successfully!`)
    }
  }

  const handleDeletePreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId)
    if (preset && confirm(`Are you sure you want to delete preset "${preset.name}"?`)) {
      const updatedPresets = presets.filter(p => p.id !== presetId)
      setPresets(updatedPresets)
      localStorage.setItem("snapshot-presets", JSON.stringify(updatedPresets))
      if (selectedPreset === presetId) {
        setSelectedPreset(null)
      }
    }
  }

  const handleStartRename = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId)
    if (preset) {
      setEditingPresetId(presetId)
      setEditingPresetName(preset.name)
    }
  }

  const handleCancelRename = () => {
    setEditingPresetId(null)
    setEditingPresetName("")
  }

  const handleSaveRename = (presetId: string) => {
    if (!editingPresetName.trim()) {
      alert("Preset name cannot be empty")
      return
    }
    
    const updatedPresets = presets.map(p => 
      p.id === presetId ? { ...p, name: editingPresetName.trim() } : p
    )
    setPresets(updatedPresets)
    localStorage.setItem("snapshot-presets", JSON.stringify(updatedPresets))
    setEditingPresetId(null)
    setEditingPresetName("")
  }

  const handleCreateSnapshot = async () => {
    if (selectedPaths.size === 0) {
      alert("Please select at least one folder or file to snapshot")
      return
    }

    const existingPaths = getAllPathsFromTree(folderStructure)
    const pathsToSend = Array.from(selectedPaths).filter((p) => existingPaths.has(p))
    const pathsRemovedCount = selectedPaths.size - pathsToSend.length

    if (pathsToSend.length === 0) {
      alert("None of the selected paths exist on disk. Refresh the page to load the current folder tree, then try again.")
      return
    }

    setCreating(true)
    setResult(null)

    try {
      const response = await fetch("/api/snapshot/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          snapshotPath,
          selectedPaths: pathsToSend,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setResult({
          success: true,
          message: data.message,
          snapshotName: data.snapshotName,
          filesCopied: data.filesCopied,
          pathsRemovedCount: pathsRemovedCount > 0 ? pathsRemovedCount : undefined,
        })
        // Reload latest snapshot info after creation
        fetch(`/api/snapshot/latest?path=${encodeURIComponent(snapshotPath)}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.success && data.latestSnapshot) {
              setLatestSnapshot(data.latestSnapshot)
            }
          })
          .catch((err) => {
            console.error("Error loading latest snapshot:", err)
          })
      } else {
        setResult({
          success: false,
          error: data.error || "Failed to create snapshot",
        })
      }
    } catch {
      setResult({
        success: false,
        error: "Failed to create snapshot",
      })
    } finally {
      setCreating(false)
    }
  }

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
                  logo={sidebarConfig?.branding.logo}
                  appName={sidebarConfig?.branding.appName}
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
            {sidebarConfig && (
              <>
                <SidebarGroupedMenuItems data={sidebarConfig.mainMenuItems} />
                {sidebarConfig.sidebarSections.map((section) => (
                  <SidebarGroupedMenuItems
                    key={section.groupLabel || "main"}
                    data={section.items}
                    groupLabel={section.groupLabel}
                  />
                ))}
              </>
            )}
          </SidebarContent>

          {sidebarConfig && (sidebarConfig.sidebarFooter.showUpgradeCard || sidebarConfig.sidebarFooter.showPlaceholder) && (
            <SidebarFooter className="[[data-state=collapsed]_&]:hidden">
              {sidebarConfig.sidebarFooter.showUpgradeCard ? (
                <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4">
                  <p className="truncate text-xl font-semibold">{sidebarConfig.sidebarFooter.upgradeCard?.title}</p>
                  <p className="text-sidebar-foreground/70 truncate text-sm">
                    <span className="text-base font-medium">{sidebarConfig.sidebarFooter.upgradeCard?.currentUsage}</span> of {sidebarConfig.sidebarFooter.upgradeCard?.totalCapacity}
                  </p>
                  <Progress value={sidebarConfig.sidebarFooter.upgradeCard?.progressPercentage || 0} className="h-2" />
                  <Button className="truncate" asChild>
                    <a href={sidebarConfig.sidebarFooter.upgradeCard?.ctaHref || "#"}>{sidebarConfig.sidebarFooter.upgradeCard?.ctaLabel}</a>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4 min-h-[140px]">
                  {/* Placeholder space - replace this div content when ready */}
                </div>
              )}
            </SidebarFooter>
          )}
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-0 z-50 border-b">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 sm:px-6">
              <div className="ml-auto flex items-center gap-1.5">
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
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.push("/")} title="Back to main page">
                  <ArrowLeft className="size-4" />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold">Snapshot Management</h1>
                  <p className="text-muted-foreground mt-1">
                    Create snapshots of your project to track changes over time
                  </p>
                </div>
              </div>

              {/* Snapshot Path Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle>Snapshot Storage Path</CardTitle>
                  <CardDescription>
                    Configure where snapshots will be stored. Path is saved to localStorage.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="snapshot-path">Snapshot Directory Path</Label>
                    <div className="flex gap-2">
                      <Input
                        id="snapshot-path"
                        type="text"
                        value={snapshotPath}
                        onChange={(e) => setSnapshotPath(e.target.value)}
                        placeholder="snapshots"
                        className="flex-1"
                      />
                      <Button onClick={handleSavePath} variant="outline">
                        <Save className="size-4 mr-2" />
                        Save Path
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Enter a relative path (e.g., &quot;snapshots&quot;) or absolute path. Default: &quot;snapshots&quot;
                    </p>
                  </div>
                  
                  {/* Latest Snapshot Info */}
                  {latestSnapshot && (
                    <div className="rounded-lg border p-4 bg-muted/30">
                      <p className="text-sm font-medium mb-1">Last Snapshot</p>
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">{latestSnapshot.name}</span>
                        {latestSnapshot.created && (
                          <span className="ml-2">
                            • Created: {new Date(latestSnapshot.created).toLocaleString()}
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Presets */}
              <Card>
                <CardHeader>
                  <CardTitle>Presets</CardTitle>
                  <CardDescription>
                    Save and load common folder/file selections for quick access
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="preset-name">Save Current Selection as Preset</Label>
                    <div className="flex gap-2">
                      <Input
                        id="preset-name"
                        type="text"
                        value={presetName}
                        onChange={(e) => setPresetName(e.target.value)}
                        placeholder="Enter preset name (e.g., 'Full Project', 'Source Only')"
                        className="flex-1"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleSavePreset()
                          }
                        }}
                      />
                      <Button onClick={handleSavePreset} variant="outline">
                        <Bookmark className="size-4 mr-2" />
                        Save Preset
                      </Button>
                    </div>
                  </div>

                  {presets.length > 0 && (
                    <div className="space-y-2">
                      <Label>Saved Presets</Label>
                      <div className="space-y-2">
                        {presets.map((preset) => (
                          <div
                            key={preset.id}
                            className="flex items-center justify-between rounded-lg border p-3 bg-muted/30"
                          >
                            <div className="flex-1">
                              {editingPresetId === preset.id ? (
                                <div className="flex items-center gap-2">
                                  <Input
                                    type="text"
                                    value={editingPresetName}
                                    onChange={(e) => setEditingPresetName(e.target.value)}
                                    className="h-7 text-sm"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        handleSaveRename(preset.id)
                                      } else if (e.key === "Escape") {
                                        handleCancelRename()
                                      }
                                    }}
                                    autoFocus
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleSaveRename(preset.id)}
                                    className="h-7 w-7 p-0"
                                  >
                                    <Check className="size-3 text-green-600" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelRename}
                                    className="h-7 w-7 p-0"
                                  >
                                    <X className="size-3 text-muted-foreground" />
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-sm font-medium">{preset.name}</p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                {preset.paths.length} item{preset.paths.length !== 1 ? "s" : ""} selected
                              </p>
                            </div>
                            {editingPresetId !== preset.id && (
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleLoadPreset(preset.id)}
                                >
                                  <BookmarkCheck className="size-4 mr-1" />
                                  Load
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleStartRename(preset.id)}
                                >
                                  <Edit2 className="size-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeletePreset(preset.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Folder Selection — same display and logic as export Preview: Included/Excluded */}
              <Card>
                <CardHeader>
                  <CardTitle>Preview: Included/Excluded</CardTitle>
                  <CardDescription>
                    Use checkboxes to include or exclude folders and files from the snapshot. Checked = included, unchecked = excluded.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-8 rounded-lg border bg-muted/30">
                      <Loader2 className="size-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <>
                      <div className="rounded-lg border p-4 max-h-[500px] overflow-y-auto bg-muted/30">
                        <User00IncludedExcludedTree
                          items={folderStructure}
                          isIncluded={(path) => selectedPaths.has(path)}
                          onToggleIncluded={handleToggleIncluded}
                          defaultExpandedLevels={0}
                        />
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p>Included: {selectedPaths.size} item{selectedPaths.size !== 1 ? "s" : ""}</p>
                        {selectedPaths.size > 0 && (
                          <p className="mt-1 text-xs">
                            {Array.from(selectedPaths).slice(0, 5).join(", ")}
                            {selectedPaths.size > 5 && ` ... and ${selectedPaths.size - 5} more`}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Create Snapshot */}
              <Card>
                <CardHeader>
                  <CardTitle>Create Snapshot</CardTitle>
                  <CardDescription>
                    Create a new snapshot with the selected folders and files. Previous snapshot content will be deleted.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result && (
                    <div className={`rounded-lg border p-4 ${
                      result.success 
                        ? "border-green-500/50 bg-green-500/10" 
                        : "border-destructive bg-destructive/10"
                    }`}>
                      <div className="flex items-start gap-3">
                        {result.success ? (
                          <CheckCircle2 className="size-5 text-green-600 mt-0.5" />
                        ) : (
                          <AlertCircle className="size-5 text-destructive mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className={`font-medium ${
                            result.success ? "text-green-600" : "text-destructive"
                          }`}>
                            {result.success ? "Success!" : "Error"}
                          </p>
                          <p className="text-sm mt-1">
                            {result.message || result.error}
                          </p>
                          {result.success && result.snapshotName && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Snapshot: {result.snapshotName} ({result.filesCopied} files copied)
                            </p>
                          )}
                          {result.success && result.pathsRemovedCount != null && result.pathsRemovedCount > 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-500 mt-2">
                              {result.pathsRemovedCount} selected path{result.pathsRemovedCount !== 1 ? "s" : ""} no longer exist and were removed from this snapshot.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={handleCreateSnapshot} 
                    disabled={creating || loading || selectedPaths.size === 0}
                    className="w-full"
                    size="lg"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Creating Snapshot...
                      </>
                    ) : (
                      <>
                        <FolderTree className="size-4 mr-2" />
                        Create Snapshot
                      </>
                    )}
                  </Button>

                  <div className="rounded-lg border p-4 bg-muted/50">
                    <p className="text-sm font-medium mb-2">What this does:</p>
                    <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                      <li>Deletes any previous content in the snapshot directory</li>
                      <li>Creates a new snapshot folder with date-based name (e.g., src-snapshot-12-24-2024)</li>
                      <li>Copies only the selected folders and files to the snapshot</li>
                      <li>Preserves directory structure</li>
                      <li>Snapshot is local-only and never exported to GitHub</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  )
}


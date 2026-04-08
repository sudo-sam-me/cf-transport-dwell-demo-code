"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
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
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

import LanguageDropdown from "@/components/builder/dropdown-language"
import ActivityDialog from "@/components/builder/dialog-activity"
import NotificationDropdown from "@/components/builder/dropdown-notification"
import ProfileDropdown from "@/components/builder/dropdown-profile"
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Loader2, FileCode, CheckCircle2, AlertCircle, FileTextIcon, Github, X, Plus, Trash2, FolderTree, Bookmark, BookmarkCheck, Edit2, Check } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import {
  convertToRenderedItems,
  type MenuSubItem,
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
} from "@/lib/sidebar-config-loader"
import { getErrorMessage } from "@/lib/error-utils"
import { type FolderItem } from "@/components/prosera/user00_folder-tree-selector"
import { User00IncludedExcludedTree } from "@/components/prosera/user00_included-excluded-tree"
import { cn } from "@/lib/utils"

// Mirror github-export API logic so the preview matches what will actually be excluded
function matchesExclusionPath(relativePath: string, userExclusions: string[]): boolean {
  const normalizedPath = relativePath.replace(/\\/g, "/")
  for (const exclusion of userExclusions) {
    const normalizedExclusion = exclusion.replace(/\\/g, "/").replace(/^[/\\]+/, "")
    if (normalizedPath === normalizedExclusion) return true
    if (normalizedPath.startsWith(normalizedExclusion + "/")) return true
    if (normalizedExclusion.includes("*")) {
      const regexPattern = normalizedExclusion
        .replace(/\./g, "\\.")
        .replace(/\*\*/g, "GLOB_DOUBLE_STAR")
        .replace(/\*/g, "[^/]*")
        .replace(/GLOB_DOUBLE_STAR/g, ".*")
      const regex = new RegExp(`^${regexPattern}$`)
      const fileName = normalizedPath.split("/").pop() || ""
      if (regex.test(fileName) || regex.test(normalizedPath)) return true
    }
    if (normalizedExclusion.endsWith("/") && normalizedPath.startsWith(normalizedExclusion)) return true
  }
  return false
}

type ComponentSummary = {
  name: string
  category: string
  importPath: string
  description?: string
}

const SidebarGroupedMenuItems = ({ data, groupLabel }: { data: RenderedMenuItem[]; groupLabel?: string }) => {
  return (
    <SidebarGroup>
      {groupLabel && <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {data.map((item) =>
            item.items ? (
              <Collapsible className="group/collapsible" key={item.label}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip={item.label}>
                      <item.icon />
                      <span>{item.label}</span>
                      <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items.map((subItem: MenuSubItem) => (
                        <SidebarMenuSubItem key={subItem.label}>
                          <SidebarMenuSubButton className="justify-between" asChild>
                            <a href={subItem.href}>
                              {subItem.label}
                              {subItem.badge && (
                                <span className="bg-primary/10 flex h-5 min-w-5 items-center justify-center rounded-full text-xs">
                                  {subItem.badge}
                                </span>
                              )}
                            </a>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            ) : (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton tooltip={item.label} asChild>
                  <a href={item.href || "#"}>
                    <item.icon />
                    <span>{item.label}</span>
                  </a>
                </SidebarMenuButton>
                {item.badge && <SidebarMenuBadge className="bg-primary/10 rounded-full">{item.badge}</SidebarMenuBadge>}
              </SidebarMenuItem>
            )
          )}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

const presetSuggestions = [
  "next.config.ts",
  "next.config.js",
  "next.config.mjs",
  "next-env.d.ts",
  "eslint.config.mjs",
  "postcss.config.mjs",
  "postcss.config.js",
  "tsconfig.json",
  "jsconfig.json",
  "tailwind.config.ts",
  "tailwind.config.js",
  "dummy",
]

export default function SettingsExportPage() {
  const router = useRouter()
  const [generating, setGenerating] = React.useState(false)
  const [result, setResult] = React.useState<{ success: boolean; message?: string; componentCount?: number; error?: string } | null>(null)
  const [components, setComponents] = React.useState<ComponentSummary[]>([])
  const [loading, setLoading] = React.useState(true)
  const [exportResult, setExportResult] = React.useState<{ success: boolean; message?: string; changelog?: string; error?: string } | null>(null)
  const [exporting, setExporting] = React.useState(false)
  const [exportingType, setExportingType] = React.useState<"full" | "clean" | null>(null)
  const [exclusions, setExclusions] = React.useState<string[]>([])
  const [newExclusion, setNewExclusion] = React.useState("")
  const [folderStructure, setFolderStructure] = React.useState<FolderItem[]>([])
  const [loadingFolders, setLoadingFolders] = React.useState(false)
  const [exportExclusionPresets, setExportExclusionPresets] = React.useState<Array<{ id: string; name: string; exclusions: string[] }>>([])
  const [exclusionPresetName, setExclusionPresetName] = React.useState("")
  const [selectedExclusionPreset, setSelectedExclusionPreset] = React.useState<string | null>(null)
  const [editingExclusionPresetId, setEditingExclusionPresetId] = React.useState<string | null>(null)
  const [editingExclusionPresetName, setEditingExclusionPresetName] = React.useState("")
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

  // Load component list on mount
  React.useEffect(() => {
    fetch("/api/generate-components-docs")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setComponents(data.components || [])
        }
        setLoading(false)
      })
      .catch((error: unknown) => {
        console.error("Error loading components docs data:", getErrorMessage(error))
        setLoading(false)
      })
  }, [])

  // Load exclusions from localStorage on mount
  React.useEffect(() => {
    const stored = localStorage.getItem("github-export-exclusions")
    if (stored) {
      try {
        setExclusions(JSON.parse(stored))
      } catch (e) {
        console.error("Error parsing exclusions:", e)
      }
    } else {
      const defaults = [
        "next.config.ts",
        "next.config.js",
        "next.config.mjs",
        "next-env.d.ts",
        "eslint.config.mjs",
        "postcss.config.mjs",
        "postcss.config.js",
        "tsconfig.json",
        "dummy",
      ]
      setExclusions(defaults)
      localStorage.setItem("github-export-exclusions", JSON.stringify(defaults))
    }
  }, [])

  React.useEffect(() => {
    if (exclusions.length > 0) {
      localStorage.setItem("github-export-exclusions", JSON.stringify(exclusions))
    }
  }, [exclusions])

  // Load export-exclusion presets (separate from snapshot presets)
  React.useEffect(() => {
    const stored = localStorage.getItem("github-export-exclusion-presets")
    if (stored) {
      try {
        setExportExclusionPresets(JSON.parse(stored))
      } catch (e) {
        console.error("Error loading export exclusion presets:", e)
      }
    }
  }, [])

  // Load folder structure for export exclusion preview
  React.useEffect(() => {
    setLoadingFolders(true)
    fetch("/api/snapshot/folders")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setFolderStructure(data.structure || [])
        setLoadingFolders(false)
      })
      .catch(() => setLoadingFolders(false))
  }, [])

  const handleAddExclusion = () => {
    if (newExclusion.trim() && !exclusions.includes(newExclusion.trim())) {
      setExclusions([...exclusions, newExclusion.trim()])
      setNewExclusion("")
      setSelectedExclusionPreset(null)
    }
  }

  const handleRemoveExclusion = (exclusion: string) => {
    setExclusions(exclusions.filter((e) => e !== exclusion))
    setSelectedExclusionPreset(null)
  }

  const handleAddPreset = (preset: string) => {
    if (!exclusions.includes(preset)) {
      setExclusions([...exclusions, preset])
      setSelectedExclusionPreset(null)
    }
  }

  const handleSaveExclusionPreset = () => {
    if (!exclusionPresetName.trim()) {
      alert("Please enter a preset name")
      return
    }
    const newPreset = {
      id: Date.now().toString(),
      name: exclusionPresetName.trim(),
      exclusions: [...exclusions],
    }
    const updated = [...exportExclusionPresets, newPreset]
    setExportExclusionPresets(updated)
    localStorage.setItem("github-export-exclusion-presets", JSON.stringify(updated))
    setExclusionPresetName("")
    setSelectedExclusionPreset(newPreset.id)
    alert(`Preset "${newPreset.name}" saved successfully!`)
  }

  const handleLoadExclusionPreset = (presetId: string) => {
    const preset = exportExclusionPresets.find((p) => p.id === presetId)
    if (preset) {
      setExclusions(preset.exclusions)
      setSelectedExclusionPreset(presetId)
      alert(`Preset "${preset.name}" loaded successfully!`)
    }
  }

  const handleDeleteExclusionPreset = (presetId: string) => {
    const preset = exportExclusionPresets.find((p) => p.id === presetId)
    if (preset && confirm(`Are you sure you want to delete preset "${preset.name}"?`)) {
      const updated = exportExclusionPresets.filter((p) => p.id !== presetId)
      setExportExclusionPresets(updated)
      localStorage.setItem("github-export-exclusion-presets", JSON.stringify(updated))
      if (selectedExclusionPreset === presetId) setSelectedExclusionPreset(null)
    }
  }

  const handleStartRenameExclusionPreset = (presetId: string) => {
    const preset = exportExclusionPresets.find((p) => p.id === presetId)
    if (preset) {
      setEditingExclusionPresetId(presetId)
      setEditingExclusionPresetName(preset.name)
    }
  }

  const handleCancelRenameExclusionPreset = () => {
    setEditingExclusionPresetId(null)
    setEditingExclusionPresetName("")
  }

  const handleSaveRenameExclusionPreset = (presetId: string) => {
    if (!editingExclusionPresetName.trim()) {
      alert("Preset name cannot be empty")
      return
    }
    const updated = exportExclusionPresets.map((p) =>
      p.id === presetId ? { ...p, name: editingExclusionPresetName.trim() } : p
    )
    setExportExclusionPresets(updated)
    localStorage.setItem("github-export-exclusion-presets", JSON.stringify(updated))
    setEditingExclusionPresetId(null)
    setEditingExclusionPresetName("")
  }

  const handleToggleExcludedPreview = (path: string, excluded: boolean) => {
    // excluded true = add to exclusions (unchecked in UI); false = include = remove from exclusions (checked in UI)
    if (excluded) {
      setExclusions((prev) => (prev.includes(path) ? prev : [...prev, path]))
    } else {
      setExclusions((prev) => prev.filter((e) => e !== path))
    }
    setSelectedExclusionPreset(null)
  }

  const handleExport = async (exportType: "full" | "clean") => {
    const githubToken = localStorage.getItem("github-export-token")
    const fullRepositoryUrl = localStorage.getItem("github-full-repo-url") || ""
    const cleanRepositoryUrl = localStorage.getItem("github-clean-repo-url") || ""
    const openaiKey = localStorage.getItem("llm-openai-key") || localStorage.getItem("openai-export-key") || ""

    if (!githubToken) {
      alert("Please configure your GitHub Personal Access Token in Integrations")
      router.push("/settings/integration")
      return
    }

    const repositoryUrl = exportType === "full" ? fullRepositoryUrl : cleanRepositoryUrl
    if (!repositoryUrl) {
      alert(`Please configure the GitHub repository URL for ${exportType === "full" ? "full" : "clean"} export in Integrations`)
      router.push("/settings/integration")
      return
    }

    setExporting(true)
    setExportingType(exportType)
    setExportResult(null)

    try {
      const storedExclusions = localStorage.getItem("github-export-exclusions")
      const userExclusions = storedExclusions ? JSON.parse(storedExclusions) : []

      const response = await fetch("/api/github-export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repositoryUrl,
          exportType,
          token: githubToken,
          openaiKey: openaiKey || undefined,
          exclusions: userExclusions,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setExportResult({
          success: true,
          message: data.message,
          changelog: data.changelog,
        })
      } else {
        setExportResult({
          success: false,
          error: data.error || "Failed to export repository",
        })
      }
    } catch (error: unknown) {
      console.error("Error exporting to GitHub:", getErrorMessage(error))
      setExportResult({
        success: false,
        error: "Failed to export repository",
      })
    } finally {
      setExporting(false)
      setExportingType(null)
    }
  }

  const handleGenerateReadme = async () => {
    setGenerating(true)
    setResult(null)
    try {
      const response = await fetch("/api/generate-readme", { method: "POST" })
      const data = await response.json()
      if (data.success) {
        setResult({ success: true, message: data.message || "README.md generated successfully" })
      } else {
        setResult({ success: false, error: data.error || "Failed to generate README.md" })
      }
    } catch (error: unknown) {
      console.error("Error generating README:", getErrorMessage(error))
      setResult({ success: false, error: "Failed to generate README.md" })
    } finally {
      setGenerating(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setResult(null)

    try {
      const response = await fetch("/api/generate-components-docs", {
        method: "POST",
      })

      const data = await response.json()

      if (data.success) {
        setResult({
          success: true,
          message: data.message,
          componentCount: data.componentCount,
        })
      } else {
        setResult({
          success: false,
          error: data.error || "Failed to generate documentation",
        })
      }
    } catch (error: unknown) {
      console.error("Error generating docs:", getErrorMessage(error))
      setResult({
        success: false,
        error: "Failed to generate documentation",
      })
    } finally {
      setGenerating(false)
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
                {/* Main menu (no group label) */}
                <SidebarGroupedMenuItems data={sidebarConfig.mainMenuItems} />
                
                {/* Sections with group labels */}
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
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold">{sidebarConfig.sidebarFooter.upgradeCard?.title}</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{sidebarConfig.sidebarFooter.upgradeCard?.currentUsage}</span>
                      <span className="text-muted-foreground">{sidebarConfig.sidebarFooter.upgradeCard?.totalCapacity}</span>
                    </div>
                    <Progress value={sidebarConfig.sidebarFooter.upgradeCard?.progressPercentage || 0} className="h-2" />
                  </div>
                  <Button size="sm" className="w-full" asChild>
                    <a href={sidebarConfig.sidebarFooter.upgradeCard?.ctaHref || "#"}>{sidebarConfig.sidebarFooter.upgradeCard?.ctaLabel}</a>
                  </Button>
                </div>
              ) : sidebarConfig.sidebarFooter.showPlaceholder ? (
                <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4 min-h-[140px]">
                  {/* Placeholder space */}
                </div>
              ) : null}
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
                  <h1 className="text-3xl font-bold">Export Documentation</h1>
                  <p className="text-muted-foreground mt-1">
                    Generate and export documentation files for your project
                  </p>
                </div>
              </div>

              {/* Component Documentation */}
              <Card>
                <CardHeader>
                  <CardTitle>Component Documentation</CardTitle>
                  <CardDescription>
                    Automatically regenerate PROSERA-COMPONENTS.md file with all available components
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="size-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Found Components:</p>
                        <div className="text-sm text-muted-foreground">
                          <p>• UI Components: {components.filter(c => c.category === "ui").length}</p>
                          <p>• ShadCN Studio Components: {components.filter(c => c.category === "shadcn-studio").length}</p>
                          <p>• Custom Components: {components.filter(c => c.category === "custom").length}</p>
                          <p className="mt-2 font-medium">Total: {components.length} components</p>
                        </div>
                      </div>

                      {result && result.message?.includes("PROSERA-COMPONENTS") && (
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
                              {result.componentCount && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  Generated documentation for {result.componentCount} components
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      <Button 
                        onClick={handleGenerate} 
                        disabled={generating || loading}
                        className="w-full"
                        size="lg"
                      >
                        {generating ? (
                          <>
                            <Loader2 className="size-4 animate-spin mr-2" />
                            Generating Documentation...
                          </>
                        ) : (
                          <>
                            <FileCode className="size-4 mr-2" />
                            Generate PROSERA-COMPONENTS.md
                          </>
                        )}
                      </Button>

                      <div className="rounded-lg border p-4 bg-muted/50">
                        <p className="text-sm font-medium mb-2">What this does:</p>
                        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                          <li>Scans all components in <code className="text-xs bg-background px-1 py-0.5 rounded">src/components/</code></li>
                          <li>Extracts component information and descriptions</li>
                          <li>Generates PROSERA-COMPONENTS.md in the project root</li>
                          <li>Organizes components by category (UI, ShadCN Studio, Custom)</li>
                          <li>Includes import paths for easy reference</li>
                        </ul>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* README Generator */}
              <Card>
                <CardHeader>
                  <CardTitle>README.md</CardTitle>
                  <CardDescription>
                    Automatically regenerate README.md file with project information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result && result.message?.includes("README") && (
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
                        </div>
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={handleGenerateReadme} 
                    disabled={generating}
                    className="w-full"
                    size="lg"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Generating README...
                      </>
                    ) : (
                      <>
                        <FileTextIcon className="size-4 mr-2" />
                        Generate README.md
                      </>
                    )}
                  </Button>

                  <div className="rounded-lg border p-4 bg-muted/50">
                    <p className="text-sm font-medium mb-2">What this does:</p>
                    <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                      <li>Scans project structure to count components</li>
                      <li>Generates comprehensive README.md in the project root</li>
                      <li>Includes project overview, features, and setup instructions</li>
                      <li>Updates component counts and project structure automatically</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Export Exclusions */}
              <Card>
                <CardHeader>
                  <CardTitle>Export Exclusions</CardTitle>
                  <CardDescription>
                    Specify files and folders that should NOT be exported to GitHub. Save and load exclusion sets as presets (separate from Snapshot presets). These exclusions are applied to all exports.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Presets (same methodology as Snapshot; presets are separate from snapshot presets) */}
                  <div className="space-y-4">
                    <Label>Presets</Label>
                    <p className="text-sm text-muted-foreground">
                      Save and load common exclusion sets for quick access. Stored separately from Snapshot presets.
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="exclusion-preset-name">Save Current Exclusions as Preset</Label>
                      <div className="flex gap-2">
                        <Input
                          id="exclusion-preset-name"
                          type="text"
                          value={exclusionPresetName}
                          onChange={(e) => setExclusionPresetName(e.target.value)}
                          placeholder="e.g., Minimal export, Config only"
                          className="flex-1"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveExclusionPreset()
                          }}
                        />
                        <Button onClick={handleSaveExclusionPreset} variant="outline">
                          <Bookmark className="size-4 mr-2" />
                          Save Preset
                        </Button>
                      </div>
                    </div>
                    {exportExclusionPresets.length > 0 && (
                      <div className="space-y-2">
                        <Label>Saved Presets</Label>
                        <div className="space-y-2">
                          {exportExclusionPresets.map((preset) => (
                            <div
                              key={preset.id}
                              className="flex items-center justify-between rounded-lg border p-3 bg-muted/30"
                            >
                              <div className="flex-1 min-w-0">
                                {editingExclusionPresetId === preset.id ? (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="text"
                                      value={editingExclusionPresetName}
                                      onChange={(e) => setEditingExclusionPresetName(e.target.value)}
                                      className="h-7 text-sm"
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") handleSaveRenameExclusionPreset(preset.id)
                                        else if (e.key === "Escape") handleCancelRenameExclusionPreset()
                                      }}
                                      autoFocus
                                    />
                                    <Button type="button" variant="ghost" size="sm" onClick={() => handleSaveRenameExclusionPreset(preset.id)} className="h-7 w-7 p-0">
                                      <Check className="size-3 text-green-600" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="sm" onClick={handleCancelRenameExclusionPreset} className="h-7 w-7 p-0">
                                      <X className="size-3 text-muted-foreground" />
                                    </Button>
                                  </div>
                                ) : (
                                  <p className="text-sm font-medium truncate">{preset.name}</p>
                                )}
                                <p className="text-xs text-muted-foreground">
                                  {preset.exclusions.length} exclusion{preset.exclusions.length !== 1 ? "s" : ""}
                                </p>
                              </div>
                              {editingExclusionPresetId !== preset.id && (
                                <div className="flex gap-2 shrink-0">
                                  <Button type="button" variant="outline" size="sm" onClick={() => handleLoadExclusionPreset(preset.id)}>
                                    <BookmarkCheck className="size-4 mr-1" />
                                    Load
                                  </Button>
                                  <Button type="button" variant="outline" size="sm" onClick={() => handleStartRenameExclusionPreset(preset.id)}>
                                    <Edit2 className="size-4" />
                                  </Button>
                                  <Button type="button" variant="outline" size="sm" onClick={() => handleDeleteExclusionPreset(preset.id)} className="text-destructive hover:text-destructive">
                                    <Trash2 className="size-4" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Add pattern + Quick Add + Current exclusions list */}
                  <div className="space-y-2">
                    <Label htmlFor="exclusion-pattern">Add Exclusion Pattern</Label>
                    <div className="flex gap-2">
                      <Input
                        id="exclusion-pattern"
                        type="text"
                        value={newExclusion}
                        onChange={(e) => setNewExclusion(e.target.value)}
                        placeholder="e.g., next.config.ts, config/, *.config.mjs"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddExclusion()
                        }}
                        className="flex-1"
                      />
                      <Button onClick={handleAddExclusion} variant="outline">
                        <Plus className="size-4 mr-2" />
                        Add
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Supports exact file paths, folder paths, or glob patterns (e.g., <code className="text-xs bg-background px-1 py-0.5 rounded">*.config.mjs</code>, <code className="text-xs bg-background px-1 py-0.5 rounded">**/test/**</code>)
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Quick Add Common Files:</Label>
                    <div className="flex flex-wrap gap-2">
                      {presetSuggestions
                        .filter((preset) => !exclusions.includes(preset))
                        .map((preset) => (
                          <Button key={preset} variant="outline" size="sm" onClick={() => handleAddPreset(preset)} className="text-xs">
                            <Plus className="size-3 mr-1" />
                            {preset}
                          </Button>
                        ))}
                    </div>
                  </div>
                  {exclusions.length > 0 ? (
                    <div className="space-y-2">
                      <Label>Current Exclusions ({exclusions.length})</Label>
                      <div className="rounded-lg border p-3 bg-muted/30 space-y-2 max-h-48 overflow-y-auto">
                        {exclusions.map((exclusion) => (
                          <div key={exclusion} className="flex items-center justify-between rounded-md border bg-background p-2">
                            <code className="text-sm flex-1 truncate">{exclusion}</code>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveExclusion(exclusion)}
                              className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
                            >
                              <X className="size-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (confirm("Are you sure you want to clear all exclusions?")) {
                            setExclusions([])
                            setSelectedExclusionPreset(null)
                          }
                        }}
                        className="w-full"
                      >
                        <Trash2 className="size-4 mr-2" />
                        Clear All Exclusions
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-lg border p-4 bg-muted/30 text-center">
                      <p className="text-sm text-muted-foreground">No exclusions configured. All files will be exported (except default system files).</p>
                    </div>
                  )}

                  {/* Visual: folder tree with checkboxes to include/exclude */}
                  <div className="space-y-2">
                    <Label>Preview: Included/Excluded</Label>
                    <p className="text-sm text-muted-foreground">
                      Use checkboxes to include or exclude folders and files from export. Checked = included, unchecked = excluded. Changes update the exclusion list above.
                    </p>
                    {loadingFolders ? (
                      <div className="flex items-center justify-center py-8 rounded-lg border bg-muted/30">
                        <Loader2 className="size-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="rounded-lg border p-4 max-h-[500px] overflow-y-auto bg-muted/30">
                        <User00IncludedExcludedTree
                          items={folderStructure}
                          isIncluded={(path) => !matchesExclusionPath(path, exclusions)}
                          onToggleIncluded={(path, included) => handleToggleExcludedPreview(path, !included)}
                          defaultExpandedLevels={0}
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Export to GitHub */}
              <Card>
                <CardHeader>
                  <CardTitle>Export to GitHub</CardTitle>
                  <CardDescription>
                    Export your repository to GitHub with automatic changelog generation. Configure GitHub token, repository URLs, and OpenAI API key in{" "}
                    <a href="/settings/integration" className="text-primary hover:underline">Integrations</a>.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border p-4 bg-muted/50">
                    <p className="text-sm font-medium mb-2">Configuration Required:</p>
                    <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                      <li>GitHub Personal Access Token</li>
                      <li>Full Repository URL (for full export)</li>
                      <li>Clean Repository URL (for clean export)</li>
                      <li>OpenAI API Key (optional, for AI-enhanced changelog)</li>
                    </ul>
                    <p className="text-sm text-muted-foreground mt-2">
                      All settings are managed in{" "}
                      <a href="/settings/integration" className="text-primary hover:underline font-medium">Integrations</a>.
                    </p>
                  </div>

                  {exportResult && (
                    <div className={`rounded-lg border p-4 ${
                      exportResult.success 
                        ? "border-green-500/50 bg-green-500/10" 
                        : "border-destructive bg-destructive/10"
                    }`}>
                      <div className="flex items-start gap-3">
                        {exportResult.success ? (
                          <CheckCircle2 className="size-5 text-green-600 mt-0.5" />
                        ) : (
                          <AlertCircle className="size-5 text-destructive mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className={`font-medium ${
                            exportResult.success ? "text-green-600" : "text-destructive"
                          }`}>
                            {exportResult.success ? "Export Successful!" : "Export Failed"}
                          </p>
                          <p className="text-sm mt-1">
                            {exportResult.message || exportResult.error}
                          </p>
                          {exportResult.changelog && (
                            <details className="mt-3">
                              <summary className="text-sm font-medium cursor-pointer">View Changelog</summary>
                              <pre className="mt-2 p-3 bg-background rounded text-xs overflow-auto max-h-60">
                                {exportResult.changelog}
                              </pre>
                            </details>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      onClick={() => handleExport("full")}
                      disabled={exporting}
                      variant={exportingType === "full" ? "default" : "outline"}
                      className="w-full"
                      size="lg"
                    >
                      {exporting && exportingType === "full" ? (
                        <>
                          <Loader2 className="size-4 animate-spin mr-2" />
                          Exporting...
                        </>
                      ) : (
                        <>
                          <Github className="size-4 mr-2" />
                          Export Full Repository
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={() => handleExport("clean")}
                      disabled={exporting}
                      variant={exportingType === "clean" ? "default" : "outline"}
                      className="w-full"
                      size="lg"
                    >
                      {exporting && exportingType === "clean" ? (
                        <>
                          <Loader2 className="size-4 animate-spin mr-2" />
                          Exporting...
                        </>
                      ) : (
                        <>
                          <Github className="size-4 mr-2" />
                          Export Clean Repository
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="rounded-lg border p-4 bg-muted/50">
                    <p className="text-sm font-medium mb-2">Export Types:</p>
                    <ul className="text-sm text-muted-foreground space-y-2">
                      <li>
                        <strong>Full Repository:</strong> Exports everything including all administrative features (Menu, Snapshot, Changelog, Export, and Integrations submenus). Includes all API routes and export functionality.
                      </li>
                      <li>
                        <strong>Clean Repository:</strong> Exports without the Export and Changelog submenus (permanently removed). Includes Menu, Snapshot, and Integrations submenus only. Ideal for end-user distribution without administrative tools.
                      </li>
                    </ul>
                    <p className="text-sm text-muted-foreground mt-2">
                      Both exports use a hybrid changelog approach: if a pre-generated changelog exists and is current, it will be used; otherwise, a changelog will be automatically generated using snapshot comparison with semantic versioning.
                    </p>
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

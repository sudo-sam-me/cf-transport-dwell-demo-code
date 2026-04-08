"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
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
import { Progress } from "@/components/ui/progress"

import LanguageDropdown from "@/components/builder/dropdown-language"
import ActivityDialog from "@/components/builder/dialog-activity"
import NotificationDropdown from "@/components/builder/dropdown-notification"
import ProfileDropdown from "@/components/builder/dropdown-profile"
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Loader2, CheckCircle2, AlertCircle, FileText, Download, RefreshCw, Save, Sparkles } from "lucide-react"
import { getErrorMessage } from "@/lib/error-utils"
import {
  convertToRenderedItems,
  type MenuSubItem,
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
} from "@/lib/sidebar-config-loader"

// Sidebar component for rendering menu items with active highlighting and pathname-based open state
const SidebarGroupedMenuItems = ({ data, groupLabel }: { data: RenderedMenuItem[]; groupLabel?: string }) => {
  const pathname = usePathname()
  
  const isPathActive = React.useCallback(
    (href: string | undefined): boolean => {
      if (!href || href === '#' || href === '') return false
      const hrefPath = href.split('#')[0].trim()
      const currentPath = pathname.split('#')[0].trim()
      if (hrefPath === '/') return currentPath === '/'
      if (currentPath === hrefPath) return true
      if (currentPath.startsWith(hrefPath + '/')) return true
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
                        {item.items.map((subItem) => {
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

// Default prompt template
const DEFAULT_PROMPT = `Analyze the following diff and generate a changelog entry following the Keep a Changelog format.

Version: {version}
Date: {date}

Diff Content:
{diff}

Generate a changelog entry with the following structure:
## [{version}] - {date}

### Added
- List new features

### Changed
- List changes to existing functionality

### Deprecated
- List soon-to-be removed features

### Removed
- List removed features

### Fixed
- List bug fixes

### Security
- List security fixes

Focus on user-facing changes, make the summary reflect the diff’s extra context, and omit any emails, API keys, or tokens—if the diff contains those values, describe the change without echoing the sensitive value.`

export default function SettingsChangelogPage() {
  const router = useRouter()
  const [snapshotPath, setSnapshotPath] = React.useState<string>("snapshots")
  const [diffContent, setDiffContent] = React.useState<string>("")
  const [prompt, setPrompt] = React.useState<string>(DEFAULT_PROMPT)
  const [currentVersion, setCurrentVersion] = React.useState<string | null>(null)
  const [suggestedVersion, setSuggestedVersion] = React.useState<string>("1.0.0")
  const [versionChangeType, setVersionChangeType] = React.useState<"major" | "minor" | "patch">("patch")
  const [versionReasoning, setVersionReasoning] = React.useState<string>("")
  const [breakingChanges, setBreakingChanges] = React.useState<string[]>([])
  const [versionDetails, setVersionDetails] = React.useState<{
    breakingCount: number
    featureCount: number
    fixCount: number
    filesAdded: number
    filesModified: number
    filesDeleted: number
  } | null>(null)
  const [generatedChangelog, setGeneratedChangelog] = React.useState<string>("")
  const [loading, setLoading] = React.useState(true)
  const [generatingDiff, setGeneratingDiff] = React.useState(false)
  const [generatingChangelog, setGeneratingChangelog] = React.useState(false)
  const [generationProgress, setGenerationProgress] = React.useState<string>("")
  const [saving, setSaving] = React.useState(false)
  const [result, setResult] = React.useState<{ success: boolean; message?: string; error?: string } | null>(null)
  const [changelogSource, setChangelogSource] = React.useState<string | null>(null)
  const [latestSnapshot, setLatestSnapshot] = React.useState<{ name: string; created: string; modified: string; parsedDate: string | null } | null>(null)
  const [lastChangelogDate, setLastChangelogDate] = React.useState<string | null>(null)
  const [hasOpenaiKey, setHasOpenaiKey] = React.useState<boolean>(false)
  const [sidebarConfig, setSidebarConfig] = React.useState<{
    branding: { appName: string; logo?: string; tabTitle?: string }
    mainMenuItems: RenderedMenuItem[]
    sidebarSections: { groupLabel?: string; items: RenderedMenuItem[] }[]
    sidebarFooter: { showUpgradeCard: boolean; showPlaceholder: boolean; upgradeCard?: any }
  } | null>(null)
  const [sidebarLoading, setSidebarLoading] = React.useState(true)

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
        
        setSidebarLoading(false)
      })
      .catch((err) => {
        console.error("Failed to load sidebar config:", err)
        setSidebarLoading(false)
      })
  }, [])

  // Check for OpenAI key and listen for changes
  React.useEffect(() => {
    const checkOpenaiKey = () => {
      const key = localStorage.getItem("llm-openai-key") || localStorage.getItem("openai-export-key")
      setHasOpenaiKey(!!key)
    }
    
    // Check on mount
    checkOpenaiKey()
    
    // Listen for storage changes (when key is set in another tab/page)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "llm-openai-key" || e.key === "openai-export-key") {
        checkOpenaiKey()
      }
    }
    
    window.addEventListener("storage", handleStorageChange)
    
    // Also check periodically in case key is set in same tab
    const interval = setInterval(checkOpenaiKey, 1000)
    
    return () => {
      window.removeEventListener("storage", handleStorageChange)
      clearInterval(interval)
    }
  }, [])

  // Load on mount
  React.useEffect(() => {
    const storedPath = localStorage.getItem("snapshot-storage-path")
    if (storedPath) {
      setSnapshotPath(storedPath)
    }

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

    // Load prompt template from localStorage
    const storedPrompt = localStorage.getItem("changelog-prompt-template")
    if (storedPrompt) {
      setPrompt(storedPrompt)
    }

    // Load existing changelog to get current version and last changelog date
    fetch("/api/changelog/read-changelog")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setCurrentVersion(data.currentVersion || null)
          setLastChangelogDate(data.lastChangelogDate || null)
        }
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [])

  // Auto-save prompt template to localStorage when it changes
  React.useEffect(() => {
    if (prompt) {
      localStorage.setItem("changelog-prompt-template", prompt)
    }
  }, [prompt])

  const handleGenerateDiff = async () => {
    setGeneratingDiff(true)
    setResult(null)

    try {
      const response = await fetch("/api/changelog/generate-diff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshotPath }),
      })

      const data = await response.json()

      if (data.success) {
        // Load the diff file
        await handleLoadDiff()
        setResult({
          success: true,
          message: `Diff file generated successfully from ${data.snapshotName}`,
        })
      } else {
        setResult({
          success: false,
          error: data.error || "Failed to generate diff file",
        })
      }
    } catch (error: unknown) {
      console.error("Error generating diff:", getErrorMessage(error))
      setResult({
        success: false,
        error: "Failed to generate diff file",
      })
    } finally {
      setGeneratingDiff(false)
    }
  }

  const handleLoadDiff = async () => {
    try {
      const response = await fetch(`/api/changelog/read-diff?snapshotPath=${encodeURIComponent(snapshotPath)}`)
      const data = await response.json()

      if (data.success) {
        setDiffContent(data.diffContent)
        
        // Calculate version based on diff
        await handleCalculateVersion(data.diffContent)
      } else {
        setDiffContent("")
        setResult({
          success: false,
          error: data.error || "Failed to load diff file",
        })
      }
    } catch (error: unknown) {
      console.error("Error loading diff file:", getErrorMessage(error))
      setDiffContent("")
    }
  }

  const handleCalculateVersion = async (diff: string) => {
    if (!diff) return

    try {
      const response = await fetch("/api/changelog/version", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diffContent: diff }),
      })

      const data = await response.json()

      if (data.success) {
        setSuggestedVersion(data.suggestedVersion)
        setVersionChangeType(data.changeType)
        setVersionReasoning(data.reasoning)
        setBreakingChanges(data.breakingChanges || [])
        setVersionDetails(data.details || null)
      }
    } catch (error: unknown) {
      console.error("Error calculating version:", getErrorMessage(error))
    }
  }

  const handleGenerateChangelog = async () => {
    if (!diffContent) {
      setResult({
        success: false,
        error: "Please generate and load diff file first",
      })
      return
    }

    // Load OpenAI key from centralized Integrations settings
    const llmOpenaiKey = localStorage.getItem("llm-openai-key") || localStorage.getItem("openai-export-key")
    if (!llmOpenaiKey) {
      setResult({
        success: false,
        error: "Please configure your OpenAI API key in Integrations",
      })
      return
    }

    // Load OpenAI model from centralized Integrations settings
    const llmOpenaiModel = localStorage.getItem("llm-openai-model") || localStorage.getItem("changelog-openai-model") || "gpt-4o-mini"

    setGeneratingChangelog(true)
    setResult(null)
    setGenerationProgress("Splitting diff into sections...")
    setGeneratedChangelog("")

    try {
      const date = new Date().toISOString().split("T")[0]
      
      // Show progress updates
      setGenerationProgress("Processing added files...")
      
      const response = await fetch("/api/changelog/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diffContent,
          prompt,
          version: suggestedVersion,
          date,
          openaiKey: llmOpenaiKey,
          openaiModel: llmOpenaiModel,
        }),
      })

      const data = await response.json()

      if (data.success) {
        const changelog = data.changelog || ""
        setGeneratedChangelog(changelog)
        setGenerationProgress("")
        setResult({
          success: true,
          message: `Changelog generated successfully (${data.stats?.added || 0} added, ${data.stats?.modified || 0} modified, ${data.stats?.deleted || 0} deleted)`,
        })
        setChangelogSource(data.source || null)
        await saveChangelogEntry(changelog, { showSuccessMessage: false })

        // Scroll to the generated changelog after a short delay
        setTimeout(() => {
          const changelogCard = document.getElementById("generated-changelog-card")
          if (changelogCard) {
            changelogCard.scrollIntoView({ behavior: "smooth", block: "start" })
          }
        }, 100)
      } else {
        setGeneratedChangelog("")
        setGenerationProgress("")
        setResult({
          success: false,
          error: data.error || "Failed to generate changelog",
        })
        setChangelogSource(null)
      }
    } catch (error: unknown) {
      const message = getErrorMessage(error)
      console.error("Error generating changelog:", message)
      setGeneratedChangelog("")
      setGenerationProgress("")
      setResult({
        success: false,
        error: message || "Failed to generate changelog",
      })
    } finally {
      setGeneratingChangelog(false)
    }
  }

  const saveChangelogEntry = async (
    entry: string,
    options: { showSuccessMessage?: boolean } = {}
  ) => {
    const { showSuccessMessage = true } = options

    if (!entry) {
      if (showSuccessMessage) {
        setResult({
          success: false,
          error: "Please generate changelog first",
        })
      }
      return false
    }

    try {
      const response = await fetch("/api/changelog/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changelogEntry: entry,
          version: suggestedVersion,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        if (showSuccessMessage) {
          setResult({
            success: false,
            error: data.error || "Failed to save changelog",
          })
        }
        return false
      }

      if (showSuccessMessage) {
        setResult({
          success: true,
          message: "Changelog saved to CHANGELOG.md",
        })
      }

      setCurrentVersion(suggestedVersion)
      // Refresh changelog date
      try {
        const res = await fetch("/api/changelog/read-changelog")
        const readData = await res.json()
        if (readData.success) {
          setLastChangelogDate(readData.lastChangelogDate || null)
        }
      } catch (readError: unknown) {
        console.error("Error reloading changelog date:", readError)
      }

      return true
    } catch (error: unknown) {
      console.error("Error saving changelog:", getErrorMessage(error))
      if (showSuccessMessage) {
        setResult({
          success: false,
          error: "Failed to save changelog",
        })
      }
      return false
    }
  }

  const handleSaveChangelog = async () => {
    setSaving(true)
    setResult(null)
    const success = await saveChangelogEntry(generatedChangelog)
    if (!success) {
      setSaving(false)
      return
    }
    setSaving(false)
  }

  const handleDownloadDiff = () => {
    if (!diffContent) return

    const blob = new Blob([diffContent], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "changes.txt"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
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
                  {/* Placeholder space */}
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
                  <h1 className="text-3xl font-bold">Changelog Generation</h1>
                  <p className="text-muted-foreground mt-1">
                    Generate changelog entries from snapshot comparisons
                  </p>
                </div>
              </div>

              {/* Result Messages */}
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
                              {result.success && changelogSource === "no-changes" && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  Changelog was already up to date—export will reuse the existing entry.
                                </p>
                              )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Generate Diff File */}
              <Card>
                <CardHeader>
                  <CardTitle>Generate Diff File</CardTitle>
                  <CardDescription>
                    Compare the latest snapshot to the current project and generate a diff file
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Status Information */}
                  <div className="space-y-2">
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
                    
                    {/* Last Changelog Info */}
                    {lastChangelogDate && (
                      <div className="rounded-lg border p-4 bg-muted/30">
                        <p className="text-sm font-medium mb-1">Last Changelog</p>
                        <p className="text-sm text-muted-foreground">
                          Date: {new Date(lastChangelogDate).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    
                    {/* Outdated Warning */}
                    {latestSnapshot && lastChangelogDate && (() => {
                      const snapshotDate = new Date(latestSnapshot.created)
                      const changelogDate = new Date(lastChangelogDate)
                      const isOutdated = snapshotDate > changelogDate
                      
                      if (isOutdated) {
                        return (
                          <div className="rounded-lg border border-yellow-500/50 p-4 bg-yellow-500/10">
                            <div className="flex items-start gap-2">
                              <AlertCircle className="size-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-yellow-600 mb-1">Changelog Outdated</p>
                                <p className="text-sm text-muted-foreground">
                                  A new snapshot was created after the last changelog entry. 
                                  Consider generating a new changelog to reflect the latest changes.
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Snapshot: {new Date(latestSnapshot.created).toLocaleDateString()} • 
                                  Changelog: {new Date(lastChangelogDate).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      }
                      return null
                    })()}
                    
                    {/* Up to Date Indicator */}
                    {latestSnapshot && lastChangelogDate && (() => {
                      const snapshotDate = new Date(latestSnapshot.created)
                      const changelogDate = new Date(lastChangelogDate)
                      const isUpToDate = snapshotDate <= changelogDate
                      
                      if (isUpToDate) {
                        return (
                          <div className="rounded-lg border border-green-500/50 p-4 bg-green-500/10">
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="size-5 text-green-600 mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-green-600 mb-1">Changelog Up to Date</p>
                                <p className="text-sm text-muted-foreground">
                                  The changelog is current with the latest snapshot.
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      }
                      return null
                    })()}
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Snapshot Path</Label>
                    <Input
                      value={snapshotPath}
                      onChange={(e) => setSnapshotPath(e.target.value)}
                      placeholder="snapshots"
                    />
                    <p className="text-xs text-muted-foreground">
                      Path to snapshot directory (from localStorage or enter manually)
                    </p>
                  </div>
                  <Button 
                    onClick={handleGenerateDiff} 
                    disabled={generatingDiff || loading}
                    className="w-full"
                  >
                    {generatingDiff ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Generating Diff...
                      </>
                    ) : (
                      <>
                        <FileText className="size-4 mr-2" />
                        Generate Diff File
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Diff File Display */}
              <Card>
                <CardHeader>
                  <CardTitle>Diff File Content</CardTitle>
                  <CardDescription>
                    Review the diff file content. Word wrap is enabled for readability.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleLoadDiff} 
                      variant="outline"
                      disabled={loading}
                    >
                      <RefreshCw className="size-4 mr-2" />
                      Load Diff File
                    </Button>
                    {diffContent && (
                      <Button 
                        onClick={handleDownloadDiff} 
                        variant="outline"
                      >
                        <Download className="size-4 mr-2" />
                        Download Diff File
                      </Button>
                    )}
                  </div>
                  {diffContent ? (
                    <div className="rounded-lg border p-4 bg-muted/30 max-h-[400px] overflow-y-auto">
                      <pre className="text-xs whitespace-pre-wrap break-words font-mono">
                        {diffContent}
                      </pre>
                    </div>
                  ) : (
                    <div className="rounded-lg border p-4 bg-muted/30 text-center text-sm text-muted-foreground">
                      No diff file loaded. Generate and load diff file first.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Version Calculation */}
              {diffContent && (
                <Card>
                  <CardHeader>
                    <CardTitle>Version Number</CardTitle>
                    <CardDescription>
                      Current version and suggested next version based on diff analysis
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Current Version</Label>
                        <Input value={currentVersion || "0.0.0"} disabled />
                      </div>
                      <div>
                        <Label>Suggested Version</Label>
                        <Input 
                          value={suggestedVersion} 
                          onChange={(e) => setSuggestedVersion(e.target.value)}
                        />
                      </div>
                    </div>
                    {versionReasoning && (
                      <div className="rounded-lg border p-3 bg-muted/50 space-y-3">
                        <div>
                          <p className="text-sm font-medium">Change Type: {versionChangeType.toUpperCase()}</p>
                          <p className="text-xs text-muted-foreground mt-1">{versionReasoning}</p>
                        </div>
                        
                        {/* Show breaking changes details for MAJOR versions */}
                        {versionChangeType === "major" && breakingChanges.length > 0 && (
                          <Collapsible>
                            <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-destructive hover:text-destructive/80 w-full group">
                              <ChevronRightIcon className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                              View Breaking Changes ({breakingChanges.length})
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-2 space-y-2">
                              <div className="rounded border border-destructive/20 bg-destructive/5 p-3 space-y-2 max-h-[300px] overflow-y-auto">
                                {breakingChanges.map((change, index) => (
                                  <div key={index} className="text-xs text-muted-foreground border-l-2 border-destructive/30 pl-2 py-1">
                                    {change}
                                  </div>
                                ))}
                              </div>
                              {versionDetails && (
                                <div className="text-xs text-muted-foreground space-y-1">
                                  <p>Breaking indicators found: {versionDetails.breakingCount}</p>
                                  {versionDetails.filesDeleted > 0 && (
                                    <p>Files deleted: {versionDetails.filesDeleted}</p>
                                  )}
                                </div>
                              )}
                            </CollapsibleContent>
                          </Collapsible>
                        )}
                        
                        {/* Show details for other change types */}
                        {versionChangeType !== "major" && versionDetails && (
                          <div className="text-xs text-muted-foreground space-y-1">
                            {versionDetails.featureCount > 0 && (
                              <p>New features detected: {versionDetails.featureCount}</p>
                            )}
                            {versionDetails.filesAdded > 0 && (
                              <p>Files added: {versionDetails.filesAdded}</p>
                            )}
                            {versionDetails.fixCount > 0 && (
                              <p>Bug fixes detected: {versionDetails.fixCount}</p>
                            )}
                            {versionDetails.filesModified > 0 && (
                              <p>Files modified: {versionDetails.filesModified}</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Prompt Editor */}
              <Card>
                <CardHeader>
                  <CardTitle>OpenAI Prompt Template</CardTitle>
                  <CardDescription>
                    Customize the prompt sent to OpenAI. Use placeholders: {"{version}"}, {"{date}"}, {"{diff}"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border p-3 bg-muted/30">
                    <p className="text-sm text-muted-foreground">
                      OpenAI API key and model are configured in{" "}
                      <a href="/settings/integration" className="text-primary hover:underline font-medium">Integrations</a>.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Prompt Template</Label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      rows={15}
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Generate & Display Changelog - Combined Section */}
              <Card id="generated-changelog-card" className="border-2 border-primary/20 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {generatingChangelog ? (
                      <Loader2 className="size-5 animate-spin text-primary" />
                    ) : generatedChangelog && generatedChangelog.trim() !== "" ? (
                      <CheckCircle2 className="size-5 text-green-600" />
                    ) : result && !result.success ? (
                      <AlertCircle className="size-5 text-destructive" />
                    ) : (
                      <Sparkles className="size-5 text-primary" />
                    )}
                    Generate Changelog
                  </CardTitle>
                  <CardDescription>
                    {generatingChangelog 
                      ? generationProgress || "Generating changelog entry using OpenAI based on diff file and prompt..."
                      : generatedChangelog && generatedChangelog.trim() !== ""
                      ? "Review the generated changelog. You can regenerate with the same or modified prompt."
                      : result && !result.success
                      ? "An error occurred. Please check the error message below."
                      : "Generate changelog entry using OpenAI based on diff file and prompt"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Generate Button - Show when not generating or when changelog exists */}
                  {!generatingChangelog && (
                    <>
                      <Button 
                        onClick={handleGenerateChangelog} 
                        disabled={!diffContent || !hasOpenaiKey}
                        className="w-full"
                        size="lg"
                      >
                        {generatedChangelog && generatedChangelog.trim() !== "" ? (
                          <>
                            <RefreshCw className="size-4 mr-2" />
                            Regenerate Changelog
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-4 mr-2" />
                            Generate Changelog
                          </>
                        )}
                      </Button>
                      {(!diffContent || !hasOpenaiKey) && (
                        <p className="text-xs text-muted-foreground mt-2 space-y-1">
                          {!diffContent && (
                            <>Generate or load a diff file first to enable the changelog generator.</>
                          )}
                          {!hasOpenaiKey && (
                            <>Provide an OpenAI API key in <Link href="/settings/integration" className="text-primary underline">Integrations</Link> to unlock changelog creation.</>
                          )}
                        </p>
                      )}
                    </>
                  )}

                  {/* Loading State */}
                  {generatingChangelog && (
                    <div className="flex flex-col items-center justify-center py-8 space-y-3">
                      <Loader2 className="size-8 animate-spin text-primary" />
                      {generationProgress && (
                        <p className="text-sm text-muted-foreground">{generationProgress}</p>
                      )}
                    </div>
                  )}

                  {/* Generated Changelog Display */}
                  {generatedChangelog && generatedChangelog.trim() !== "" && !generatingChangelog && (
                    <div className="rounded-lg border p-4 bg-muted/30 max-h-[600px] overflow-y-auto">
                      <pre className="text-sm whitespace-pre-wrap break-words font-mono">
                        {generatedChangelog}
                      </pre>
                    </div>
                  )}

                  {/* Error State */}
                  {result && !result.success && !generatingChangelog && (
                    <div className="rounded-lg border border-destructive/50 p-4 bg-destructive/10">
                      <p className="text-sm text-destructive font-medium">Error:</p>
                      <p className="text-sm text-destructive mt-1">{result.error}</p>
                    </div>
                  )}

                  {/* Empty State - Only show when no changelog, no error, and not generating */}
                  {!generatedChangelog && !result && !generatingChangelog && (
                    <div className="rounded-lg border p-4 bg-muted/30 text-center py-8">
                      <p className="text-sm text-muted-foreground">
                        No changelog generated yet. Click &quot;Generate Changelog&quot; to create one.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Save Changelog */}
              {generatedChangelog && (
                <Card>
                  <CardHeader>
                    <CardTitle>Save Changelog</CardTitle>
                    <CardDescription>
                      Save the generated changelog to CHANGELOG.md in project root
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      onClick={handleSaveChangelog} 
                      disabled={saving}
                      className="w-full"
                      size="lg"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="size-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-2" />
                          Save to CHANGELOG.md
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  )
}


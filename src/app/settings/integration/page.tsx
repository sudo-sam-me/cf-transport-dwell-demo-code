"use client"

import * as React from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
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
import { ArrowLeft, CheckCircle2, AlertCircle, Eye, EyeOff, Github } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
    (href?: string) => {
      if (!href || href === "#" || href === "") return false
  
      const hrefPath = href.split("#")[0].trim()
      const currentPath = pathname.split("#")[0].trim()

      if (hrefPath === "/") return currentPath === "/"
      if (currentPath === hrefPath) return true
      if (currentPath.startsWith(`${hrefPath}/`)) return true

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
                        {item.items.map((subItem: MenuSubItem) => {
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

export default function SettingsIntegrationPage() {
  const router = useRouter()
  const [openaiKey, setOpenaiKey] = React.useState<string>("")
  const [openaiModel, setOpenaiModel] = React.useState<string>("gpt-4o-mini")
  const [claudeKey, setClaudeKey] = React.useState<string>("")
  const [claudeModel, setClaudeModel] = React.useState<string>("claude-3-5-sonnet-20241022")
  const [githubToken, setGithubToken] = React.useState<string>("")
  const [showGithubToken, setShowGithubToken] = React.useState(false)
  const [showOpenaiKey, setShowOpenaiKey] = React.useState(false)
  const [showClaudeKey, setShowClaudeKey] = React.useState(false)
  const [fullRepositoryUrl, setFullRepositoryUrl] = React.useState<string>("")
  const [cleanRepositoryUrl, setCleanRepositoryUrl] = React.useState<string>("")
  const [result, setResult] = React.useState<{ success: boolean; message?: string; error?: string } | null>(null)
  const [showGitHubExport, setShowGitHubExport] = React.useState<boolean>(true)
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

  // Check if export functionality is available (for clean exports, this will be false)
  React.useEffect(() => {
    // Try to fetch the export API route - if it doesn't exist (404), we're in a clean export
    fetch("/api/github-export", { method: "OPTIONS" })
      .then((response) => {
        // If we get a 404, export functionality doesn't exist (clean export)
        setShowGitHubExport(response.status !== 404)
      })
      .catch(() => {
        // On error, assume export is not available
        setShowGitHubExport(false)
      })
  }, [])

  // Load on mount
  React.useEffect(() => {
    // Load OpenAI settings
    const storedOpenaiKey = localStorage.getItem("llm-openai-key")
    if (storedOpenaiKey) {
      setOpenaiKey(storedOpenaiKey)
    }

    const storedOpenaiModel = localStorage.getItem("llm-openai-model")
    if (storedOpenaiModel) {
      setOpenaiModel(storedOpenaiModel)
    }

    // Load Claude settings
    const storedClaudeKey = localStorage.getItem("llm-claude-key")
    if (storedClaudeKey) {
      setClaudeKey(storedClaudeKey)
    }

    const storedClaudeModel = localStorage.getItem("llm-claude-model")
    if (storedClaudeModel) {
      setClaudeModel(storedClaudeModel)
    }

    // Load GitHub settings
    const storedGithubToken = localStorage.getItem("github-export-token")
    if (storedGithubToken) {
      setGithubToken(storedGithubToken)
    }

    const storedFullRepoUrl = localStorage.getItem("github-full-repo-url")
    if (storedFullRepoUrl) {
      setFullRepositoryUrl(storedFullRepoUrl)
    }

    const storedCleanRepoUrl = localStorage.getItem("github-clean-repo-url")
    if (storedCleanRepoUrl) {
      setCleanRepositoryUrl(storedCleanRepoUrl)
    }

    // Migrate old keys if they exist
    const oldOpenaiKey = localStorage.getItem("openai-export-key")
    if (oldOpenaiKey && !storedOpenaiKey) {
      setOpenaiKey(oldOpenaiKey)
      localStorage.setItem("llm-openai-key", oldOpenaiKey)
    }

    const oldChangelogModel = localStorage.getItem("changelog-openai-model")
    if (oldChangelogModel && !storedOpenaiModel) {
      setOpenaiModel(oldChangelogModel)
      localStorage.setItem("llm-openai-model", oldChangelogModel)
    }
  }, [])

  // Auto-save OpenAI key
  React.useEffect(() => {
    if (openaiKey) {
      localStorage.setItem("llm-openai-key", openaiKey)
      // Also update legacy keys for backward compatibility
      localStorage.setItem("openai-export-key", openaiKey)
    }
  }, [openaiKey])

  // Auto-save OpenAI model
  React.useEffect(() => {
    if (openaiModel) {
      localStorage.setItem("llm-openai-model", openaiModel)
      // Also update legacy key for backward compatibility
      localStorage.setItem("changelog-openai-model", openaiModel)
    }
  }, [openaiModel])

  // Auto-save Claude key
  React.useEffect(() => {
    if (claudeKey) {
      localStorage.setItem("llm-claude-key", claudeKey)
    }
  }, [claudeKey])

  // Auto-save Claude model
  React.useEffect(() => {
    if (claudeModel) {
      localStorage.setItem("llm-claude-model", claudeModel)
    }
  }, [claudeModel])

  // Auto-save GitHub token
  React.useEffect(() => {
    if (githubToken) {
      localStorage.setItem("github-export-token", githubToken)
    }
  }, [githubToken])

  // Auto-save repository URLs
  React.useEffect(() => {
    if (fullRepositoryUrl) {
      localStorage.setItem("github-full-repo-url", fullRepositoryUrl)
    }
  }, [fullRepositoryUrl])

  React.useEffect(() => {
    if (cleanRepositoryUrl) {
      localStorage.setItem("github-clean-repo-url", cleanRepositoryUrl)
    }
  }, [cleanRepositoryUrl])

  const handleClearOpenaiKey = () => {
    if (confirm("Are you sure you want to clear the OpenAI API key?")) {
      localStorage.removeItem("llm-openai-key")
      localStorage.removeItem("openai-export-key") // Legacy
      setOpenaiKey("")
      setResult({ success: true, message: "OpenAI API key cleared successfully" })
    }
  }

  const handleClearClaudeKey = () => {
    if (confirm("Are you sure you want to clear the Claude API key?")) {
      localStorage.removeItem("llm-claude-key")
      setClaudeKey("")
      setResult({ success: true, message: "Claude API key cleared successfully" })
    }
  }

  const handleClearGithubToken = () => {
    if (confirm("Are you sure you want to clear the GitHub token?")) {
      localStorage.removeItem("github-export-token")
      setGithubToken("")
      setResult({ success: true, message: "GitHub token cleared successfully" })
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

          <SidebarFooter>
            {sidebarConfig && sidebarConfig.sidebarFooter.showUpgradeCard && (
              <div className="rounded-lg border bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">{sidebarConfig.sidebarFooter.upgradeCard?.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {sidebarConfig.sidebarFooter.upgradeCard?.currentUsage} / {sidebarConfig.sidebarFooter.upgradeCard?.totalCapacity}
                  </span>
                </div>
                <Progress value={sidebarConfig.sidebarFooter.upgradeCard?.progressPercentage || 0} className="mb-2" />
                <Button size="sm" className="w-full" variant="default">
                  {sidebarConfig.sidebarFooter.upgradeCard?.ctaLabel}
                </Button>
              </div>
            )}
            {sidebarConfig && sidebarConfig.sidebarFooter.showPlaceholder && (
              <div className="px-2 py-4">
                <div className="flex items-center gap-2 rounded-lg border bg-card p-2">
                  <Avatar className="size-8">
                    <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
                    <AvatarFallback>SC</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">John Doe</span>
                    <span className="text-sidebar-foreground/70 text-xs">Admin</span>
                  </div>
                </div>
              </div>
            )}
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground">
            <div className="flex flex-1 items-center justify-end">
              <div className="flex items-center gap-2">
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
                        <AvatarImage src="https://github.com/shadcn.png" alt="" />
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
                  <h1 className="text-3xl font-bold">Integrations</h1>
                  <p className="text-muted-foreground mt-1">
                    Manage API keys and models for AI providers (OpenAI, Claude, etc.){showGitHubExport ? " and GitHub export settings" : ""}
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
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* OpenAI Section */}
              <Card>
                <CardHeader>
                  <CardTitle>OpenAI</CardTitle>
                  <CardDescription>
                    Configure OpenAI API key and model. Used by Export and Changelog features.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          type={showOpenaiKey ? "text" : "password"}
                          value={openaiKey}
                          onChange={(e) => setOpenaiKey(e.target.value)}
                          placeholder="sk-..."
                          className="pr-10"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full"
                          onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                        >
                          {showOpenaiKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </Button>
                      </div>
                      {openaiKey && (
                        <Button variant="outline" onClick={handleClearOpenaiKey}>
                          Clear
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your API key is automatically saved. Get your key from{" "}
                      <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        OpenAI Platform
                      </a>
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Select value={openaiModel} onValueChange={setOpenaiModel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gpt-4o-mini">GPT-4o Mini (Fast, Cost-effective)</SelectItem>
                        <SelectItem value="gpt-4o">GPT-4o (Balanced)</SelectItem>
                        <SelectItem value="gpt-4-turbo">GPT-4 Turbo (High quality)</SelectItem>
                        <SelectItem value="gpt-4">GPT-4 (Standard)</SelectItem>
                        <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (Fast, Legacy)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Model selection is automatically saved and used across all features.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Claude Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Claude (Anthropic)</CardTitle>
                  <CardDescription>
                    Configure Claude API key and model. Support coming soon to Export and Changelog features.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          type={showClaudeKey ? "text" : "password"}
                          value={claudeKey}
                          onChange={(e) => setClaudeKey(e.target.value)}
                          placeholder="sk-ant-..."
                          className="pr-10"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full"
                          onClick={() => setShowClaudeKey(!showClaudeKey)}
                        >
                          {showClaudeKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </Button>
                      </div>
                      {claudeKey && (
                        <Button variant="outline" onClick={handleClearClaudeKey}>
                          Clear
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Your API key is automatically saved. Get your key from{" "}
                      <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        Anthropic Console
                      </a>
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Select value={claudeModel} onValueChange={setClaudeModel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet (Recommended)</SelectItem>
                        <SelectItem value="claude-3-5-haiku-20241022">Claude 3.5 Haiku (Fast)</SelectItem>
                        <SelectItem value="claude-3-opus-20240229">Claude 3 Opus (High quality)</SelectItem>
                        <SelectItem value="claude-3-sonnet-20240229">Claude 3 Sonnet (Balanced)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Model selection is automatically saved.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* GitHub Export Settings - Only show if export functionality is available */}
              {showGitHubExport && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Github className="size-5" />
                      GitHub Export
                    </CardTitle>
                    <CardDescription>
                      Configure GitHub Personal Access Token and repository URLs for exporting to GitHub.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="github-token">GitHub Personal Access Token</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            id="github-token"
                            type={showGithubToken ? "text" : "password"}
                            value={githubToken}
                            onChange={(e) => setGithubToken(e.target.value)}
                            placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                            className="pr-10"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full"
                            onClick={() => setShowGithubToken(!showGithubToken)}
                          >
                            {showGithubToken ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </Button>
                        </div>
                        {githubToken && (
                          <Button variant="outline" onClick={handleClearGithubToken} className="text-destructive hover:text-destructive">
                            Clear
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Token is automatically saved. Create a token at{" "}
                        <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                          GitHub Settings
                        </a>
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="full-repository-url">Full Repository URL</Label>
                      <Input
                        id="full-repository-url"
                        type="text"
                        value={fullRepositoryUrl}
                        onChange={(e) => setFullRepositoryUrl(e.target.value)}
                        placeholder="https://github.com/username/full-repository"
                      />
                      <p className="text-xs text-muted-foreground">
                        GitHub repository URL for full export (includes all features)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="clean-repository-url">Clean Repository URL</Label>
                      <Input
                        id="clean-repository-url"
                        type="text"
                        value={cleanRepositoryUrl}
                        onChange={(e) => setCleanRepositoryUrl(e.target.value)}
                        placeholder="https://github.com/username/clean-repository"
                      />
                      <p className="text-xs text-muted-foreground">
                        GitHub repository URL for clean export (export functionality removed)
                      </p>
                    </div>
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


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
import { ArrowLeft, Loader2, FileCode, CheckCircle2, AlertCircle } from "lucide-react"
import {
  mainMenuItems,
  sidebarSections,
  sidebarFooter,
} from "@/config/sidebar-menu"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { convertToRenderedItems, type MenuSubItem, type RenderedMenuItem } from "@/lib/sidebar-config-loader"
import { getErrorMessage } from "@/lib/error-utils"

// Sidebar component for rendering menu items
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const renderedMainMenuItems = convertToRenderedItems(mainMenuItems as any)
const renderedSidebarSections = sidebarSections.map((section) => ({
  groupLabel: section.groupLabel,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  items: convertToRenderedItems(section.items as any),
}))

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

export default function GenerateComponentsDocsPage() {
  const router = useRouter()
  const [generating, setGenerating] = React.useState(false)
  const [result, setResult] = React.useState<{ success: boolean; message?: string; componentCount?: number; error?: string } | null>(null)
  const [components, setComponents] = React.useState<ComponentSummary[]>([])
  const [loading, setLoading] = React.useState(true)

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
                <User00SidebarBranding href="/" className="gap-2.5 !bg-transparent [&>svg]:size-8" />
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
            {/* Main menu (no group label) */}
            <SidebarGroupedMenuItems data={renderedMainMenuItems} />
            
            {/* Sections with group labels */}
            {renderedSidebarSections.map((section) => (
              <SidebarGroupedMenuItems
                key={section.groupLabel || "main"}
                data={section.items}
                groupLabel={section.groupLabel}
              />
            ))}
          </SidebarContent>

          {(sidebarFooter.showUpgradeCard || sidebarFooter.showPlaceholder) && (
            <SidebarFooter className="[[data-state=collapsed]_&]:hidden">
              {sidebarFooter.showUpgradeCard ? (
                <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4">
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold">{sidebarFooter.upgradeCard.title}</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{sidebarFooter.upgradeCard.currentUsage}</span>
                      <span className="text-muted-foreground">{sidebarFooter.upgradeCard.totalCapacity}</span>
                    </div>
                    <Progress value={sidebarFooter.upgradeCard.progressPercentage} className="h-2" />
                  </div>
                  <Button size="sm" className="w-full" asChild>
                    <a href={sidebarFooter.upgradeCard.ctaHref}>{sidebarFooter.upgradeCard.ctaLabel}</a>
                  </Button>
                </div>
              ) : sidebarFooter.showPlaceholder ? (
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
                <Button variant="ghost" size="icon" onClick={() => router.push("/settings/export")} title="Back to settings">
                  <ArrowLeft className="size-4" />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold">Generate Component Documentation</h1>
                  <p className="text-muted-foreground mt-1">
                    Automatically scan and regenerate PROSERA-COMPONENTS.md file
                  </p>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Component Documentation Generator</CardTitle>
                  <CardDescription>
                    This tool scans all components in your project and automatically generates the PROSERA-COMPONENTS.md file.
                    The file will be updated with all currently available components.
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
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  )
}

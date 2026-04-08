"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import React, { useState } from "react"
import { ActivityIcon, BellIcon, ChevronRightIcon, LanguagesIcon, SearchIcon } from "lucide-react"

//import "@/app/test-layout-io"
//import "@/app/test-generator"
//import { TestLayoutHook } from "./test-layout-hook"
//import { TestSplit } from "./test-split"
//import { TestResize } from "./test-resize"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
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
type UpgradeCardInfo = {
  title: string
  currentUsage: string
  totalCapacity: string
  progressPercentage: number
  ctaLabel: string
  ctaHref: string
}
import { User00DwellAnalysisBox } from "@/components/custom/user00_dwell-analysis-box"
import { User00DwellHeader } from "@/components/custom/user00_dwell-header"
import { User00DwellKpiStrip } from "@/components/custom/user00_dwell-kpi-strip"
import { User00DwellWallOfShame } from "@/components/custom/user00_dwell-wall-of-shame"
import { getLocationsSummary, getLocationEvents, CATEGORY_COLORS, CATEGORY_ORDER } from "@/lib/dwell-data"
import { demoDepotDisplay } from "@/lib/demo-terminology"
import type { LocationSummary, EventDetail } from "@/types/dwell"
import { type SpacingConfig, DEFAULT_SPACING_CONFIG } from "@/config/layout-spacing"
import { User00DarkModeToggle } from "@/components/prosera/user00_dark-mode-toggle"
import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"
import { VendorLoginScreen } from "@/components/prosera/login-screen/vendor-login-screen"
import loginLogo from "../../public/assets/logo/genlogo-v2.svg"
import {
  RightRail,
  AskSection,
  MailSection,
  useRightRailState,
  type ConversationMessage,
  type MessageAction,
  type MessageActionType,
} from "@/components/complete/right-sidebar-component"

// Dynamic config loader
import {
  type MenuSubItem,
  type RenderedMenuItem,
  type SidebarConfig,
  parseConfigFile,
  convertToRenderedItems,
  } from "@/lib/sidebar-config-loader"

const DEMO_SESSION_KEY = "prosera-demo-session"

type DocsCsvSummary = {
  fileName: string
  headers: string[]
  rowCount: number
  sampleRows: Record<string, string>[]
}

type DocsContextResponse = {
  success: boolean
  markdown?: {
    fileName: string
    lineCount: number
    excerpt: string[]
  }
  csv?: DocsCsvSummary[]
}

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

export default function Page() {
  const [sessionChecked, setSessionChecked] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  React.useEffect(() => {
    setIsAuthenticated(false)
    setSessionChecked(true)
  }, [])

  const { expanded: rightRailExpanded, setExpanded: setRightRailExpanded, activeSection: rightRailSection, setActiveSection: setRightRailSection } = useRightRailState()
  const [askInput, setAskInput] = useState("")
  const [askResponse, setAskResponse] = useState("")
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([])
  const [docsContext, setDocsContext] = React.useState<DocsContextResponse | null>(null)
  const rightRailQuickPrompts = React.useMemo(
    () => [
      "Why is this depot in Structural Deviations Top 10?",
      "Is this issue primarily Monthly, Weekday, or both?",
      "Which month contributed the most critical events for this depot?",
      "Which weekday shows the highest critical concentration for this depot?",
      "What are the top 3 RCA dimensions to fix first (code, type, brand, partner)?",
      "Summarize the Deviation Context and recommend next actions.",
      "How should Ops prioritize interventions for this depot this week?",
      "What does the business requirements spec define as structural deviation?",
      "Explain Type, Code, Event, and Description definitions from docs/data.",
    ],
    []
  )

  const [spacingConfig, setSpacingConfig] = React.useState<SpacingConfig>(DEFAULT_SPACING_CONFIG)
  const [locations, setLocations] = React.useState<LocationSummary[]>([])
  const [selectedDepot, setSelectedDepot] = React.useState<string | null>(null)
  const [selectedEvents, setSelectedEvents] = React.useState<EventDetail[] | null>(null)
  const [eventsLoading, setEventsLoading] = React.useState(false)
  const selectedLocation = React.useMemo(
    () => locations.find((l) => l.depot === selectedDepot) ?? null,
    [locations, selectedDepot]
  )

  const generateAskResponseStub = React.useCallback(
    (prompt: string) => {
      const lower = prompt.toLowerCase()
      const csvByName = new Map(
        (docsContext?.csv ?? []).map((entry) => [entry.fileName.toLowerCase(), entry])
      )
      const typeCsv = csvByName.get("export_description.xlsx - type.csv")
      const codeCsv = csvByName.get("export_description.xlsx - code.csv")
      const eventCsv = csvByName.get("export_description.xlsx - event.csv")
      const descriptionCsv = csvByName.get("export_description.xlsx - description.csv")
      const hasDocs = Boolean(docsContext?.success)
      const selectedDepot = selectedLocation?.depot
      const selectedDepotDemo = selectedDepot ? demoDepotDisplay(selectedDepot) : ""
      const agg = selectedLocation?.aggregate
      const months = selectedLocation?.months
      const monthEntries = (["2024-10", "2024-11", "2024-12"] as const).map((m) => ({
        month: m,
        tripCount: months?.[m]?.tripCount ?? 0,
        criticalCount: months?.[m]?.criticalCount ?? 0,
        percentCritical: months?.[m]?.percentCritical ?? 0,
      }))
      const worstMonth = [...monthEntries].sort((a, b) => b.criticalCount - a.criticalCount)[0]

      const allCsvRows = (docsContext?.csv ?? []).flatMap((csv) =>
        csv.sampleRows.map((row) => ({ fileName: csv.fileName, row }))
      )
      const tokenMatch = prompt.match(/\b([A-Za-z]{2,6})\b/g) ?? []
      const candidateTokens = tokenMatch.map((t) => t.toUpperCase())
      const stopWords = new Set(["WHAT", "IS", "THE", "UNDER", "BRAND", "CODE", "EVENT", "TYPE", "AND", "FOR"])
      const queryTokens = candidateTokens.filter((t) => !stopWords.has(t))
      const isDocsIntent =
        lower.includes("documentation") ||
        lower.includes("document") ||
        lower.includes("export_description") ||
        lower.includes(".csv") ||
        lower.includes("definition") ||
        lower.includes("meaning") ||
        lower.includes("what is") ||
        lower.includes("under brand") ||
        lower.includes("dictionary")
      const isBusinessReqSummaryIntent =
        (lower.includes("business requirement") || lower.includes("brs")) &&
        (lower.includes("gist") ||
          lower.includes("summary") ||
          lower.includes("summarize") ||
          lower.includes("overview") ||
          lower.includes("key points"))
      const isBusinessReqEvaluationIntent =
        (lower.includes("business requirement") || lower.includes("brs")) &&
        (lower.includes("implemented") ||
          lower.includes("features have you implemented") ||
          lower.includes("what have you implemented") ||
          lower.includes("implementation status") ||
          lower.includes("implementation") ||
          lower.includes("coverage") ||
          lower.includes("progress") ||
          lower.includes("how much") ||
          lower.includes("self-evaluation") ||
          lower.includes("self evaluation") ||
          lower.includes("evaluate"))
      const isStructuralDeviationIntent =
        lower.includes("structural deviation") ||
        (lower.includes("business requirements") && lower.includes("structural"))

      if (isDocsIntent && queryTokens.length > 0) {
        for (const token of queryTokens) {
          const hit = allCsvRows.find(({ row }) =>
            Object.values(row).some((value) => String(value).trim().toUpperCase() === token)
          )
          if (hit) {
            const row = hit.row
            const bestCode = row.Code || row.Enseigne || row.Event || row.Type || token
            const bestMeaning =
              row["Meaning (EN)"] ||
              row["Description (EN)"] ||
              row["Description EN"] ||
              row["Description EN/FR"] ||
              row["Short description"] ||
              row["Signification (EN)"] ||
              "Definition not available"
            return `${bestCode}: ${bestMeaning}. (Source: ${hit.fileName})`
          }
        }
      }

      if (isBusinessReqEvaluationIntent) {
        return [
          "Business Requirements implementation self-evaluation:",
          "• Overall coverage: approximately 80-85% implemented in the current prototype.",
          "• Implemented well: LOD-focused dwell analytics, Structural Deviations Top 10 ranking/context, RCA rollups by month/weekday, docs-backed AI glossary responses, and intervention-oriented action flows.",
          "• Partially implemented: decision-log workflow and arbitration process are represented in analysis/action guidance but not as a full persisted workflow engine.",
          "• Not fully implemented yet: configurable cost simulation (hourly parameter) and a complete value-realization report comparing pre/post adaptation windows.",
          "• Next priorities: add explicit workflow state tracking (root cause -> optimization -> arbitration -> execution) and post-change ROI/JIT impact reporting modules.",
        ].join("\n")
      }

      if (isBusinessReqSummaryIntent) {
        return [
          "Business Requirements gist:",
          "• Build a dwell-time monitoring and remediation dashboard for JIT in-store performance.",
          "• Capture route-level signals (site, goods type, flow/code, triggers, planned vs actual dwell).",
          "• Classify deviations with configurable thresholds and identify structural patterns (monthly/weekday).",
          "• Provide Executive, Managerial, and Operational views including Structural Deviations Top 10 drill-downs.",
          "• Support root-cause logging, optimization decisioning, cost-impact analysis, and post-change value tracking.",
          "• Use export dictionaries (Type, Code, Event, Brand, Units, etc.) as reference context for interpretation.",
        ].join("\n")
      }

      if (isStructuralDeviationIntent) {
        const line = docsContext?.markdown?.excerpt.find((entry) =>
          entry.toLowerCase().includes("structural deviation")
        )
        const fallback =
          "Structural Deviation is when >=50% of monthly deliveries are Very High (>15 min) or >=75% on the same weekday in the rolling month."
        return `${line || fallback}${hasDocs ? " (Source: Business Requirements Specifications)." : ""}`
      }

      if (!selectedLocation && isDocsIntent && (lower.includes("type") || lower.includes("code") || lower.includes("event") || lower.includes("description") || lower.includes("editeur") || lower.includes("enseigne") || lower.includes("unit") || lower.includes("brand"))) {
        const typeExample = typeCsv?.sampleRows.slice(0, 2).map((row) => `${row.Type || "N/A"}: ${row["Description (EN)"] || row["Description (FR)"] || "N/A"}`).join(" | ") || "N/A"
        const codeExample = codeCsv?.sampleRows.slice(0, 3).map((row) => `${row.Code || "N/A"}: ${row["Meaning (EN)"] || row["Signification (FR)"] || "N/A"}`).join(" | ") || "N/A"
        const eventExample = eventCsv?.sampleRows.slice(0, 3).map((row) => `${row.Event || Object.values(row)[0] || "N/A"}`).join(" | ") || "N/A"
        const descriptionExample = descriptionCsv?.sampleRows.slice(0, 2).map((row) => `${row.Description || row["Description (EN)"] || Object.values(row)[0] || "N/A"}`).join(" | ") || "N/A"
        return [
          `Document context loaded from export dictionaries.`,
          `Type examples: ${typeExample}`,
          `Code examples: ${codeExample}`,
          `Event examples: ${eventExample}`,
          `Description examples: ${descriptionExample}`,
        ].join("\n")
      }

      if (!selectedLocation) {
        return hasDocs && isDocsIntent
          ? "I can answer from docs context directly. Ask with the exact term, for example: `What is CMI under Brand?`"
          : hasDocs
          ? "You can ask documentation questions without selecting a depot. Example: “What is CMI under Brand?”"
          : "Documentation context is loading. Please retry in a moment."
      }

      if (lower.includes("wall of shame") || lower.includes("structural deviations top 10") || lower.includes("top 10")) {
        return `Depot **${selectedDepotDemo}** is ranked in Structural Deviations Top 10 with **${agg?.totalTrips ?? 0} trips** and **${agg?.totalCritical ?? 0} critical events** (${(agg?.percentCritical ?? 0).toFixed(2)}% critical). Deviation Context: ${agg?.deviationContext || "None"}.`
      }
      if (lower.includes("month")) {
        return `For **${selectedDepotDemo}**, the highest monthly critical volume is **${worstMonth?.month ?? "N/A"}** with **${worstMonth?.criticalCount ?? 0}** critical events out of **${worstMonth?.tripCount ?? 0}** trips (${(worstMonth?.percentCritical ?? 0).toFixed(2)}%).`
      }
      if (lower.includes("weekday")) {
        return `Use the Weekday Breakdown in RCA for **${selectedDepotDemo}** to identify day-level concentration. It is aligned to the store totals shown at the Structural Deviations Top 10 row (Trips: ${agg?.totalTrips ?? 0}, Critical: ${agg?.totalCritical ?? 0}).`
      }
      if (lower.includes("deviation context") || lower.includes("action")) {
        return `Deviation Context for **${selectedDepotDemo}**: ${agg?.deviationContext || "None"}\n\nRecommended next steps:\n• Validate operational root causes in RCA (code/type/partner)\n• Prioritize recurring month/day patterns first\n• Track intervention impact on critical count week-over-week`
      }

      return `For **${selectedDepotDemo}**, current severity is **${(agg?.percentCritical ?? 0).toFixed(2)}% critical** (${agg?.totalCritical ?? 0}/${agg?.totalTrips ?? 0}). Ask about monthly, weekday, or RCA dimensions to drill deeper.`
    },
    [docsContext, selectedLocation]
  )

  const handleAddRailMessage = React.useCallback(
    (
      role: "user" | "assistant",
      content: string,
      actions?: MessageAction[],
      question?: string
    ) => {
      const messageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const shouldType = role === "assistant"
      const message: ConversationMessage = {
        id: messageId,
        role,
        content,
        timestamp: new Date(),
        isTyping: shouldType,
        actions,
      }
      setConversationHistory((prev) => [...prev, message])
      return messageId
    },
    []
  )

  const handleUpdateRailMessage = React.useCallback(
    (messageId: string, updates: Partial<ConversationMessage>) => {
      setConversationHistory((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, ...updates } : m))
      )
    },
    []
  )

  const handleMarkRailMessageTyping = React.useCallback(
    (messageId: string, isTyping: boolean) => {
      setConversationHistory((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isTyping } : m))
      )
    },
    []
  )

  const handleRailMessageAction = React.useCallback(
    async (
      messageId: string,
      actionId: string,
      actionType: MessageActionType,
      metadata?: Record<string, unknown>
    ) => {
      const action = String(metadata?.action || "")
      const depot = selectedLocation?.depot
      const depotDemo = depot ? demoDepotDisplay(depot) : ""
      let response = ""

      if (action === "ask_suggested_prompt") {
        const suggestedPrompt = String(metadata?.prompt || "").trim()
        if (suggestedPrompt) {
          const suggestedResponse = generateAskResponseStub(suggestedPrompt)
          handleAddRailMessage("user", suggestedPrompt)
          handleAddRailMessage("assistant", suggestedResponse)
          return
        }
        response = "Suggested prompt was empty. Please try again."
      } else if (action === "open_rca_panel") {
        response = depot
          ? `RCA focus set for **${depotDemo}**. Review Monthly, Weekday, and top RCA dimensions to prioritize interventions.`
          : "Select a depot first to open RCA context."
      } else if (action === "create_intervention_plan") {
        response = depot
          ? `Intervention plan drafted for **${depotDemo}**:\n• Validate top code/type/partner drivers\n• Assign owner for highest critical month/day pattern\n• Track weekly critical count reduction target`
          : "Select a depot first to create an intervention plan."
      } else if (action === "notify_ops_lead") {
        response = depot
          ? `Ops lead notification prepared for **${depotDemo}** with current Structural Deviations Top 10 metrics and Deviation Context.`
          : "No depot selected. Notification not sent."
      } else if (actionType === "acknowledge") {
        response = "Acknowledged. Monitoring next updates in this session."
      } else {
        response = "Action received and logged for this dwell-time review flow."
      }

      handleAddRailMessage("assistant", response)
    },
    [handleAddRailMessage, selectedLocation]
  )

  React.useEffect(() => {
    fetch("/api/layout-spacing/read")
      .then((r) => r.json())
      .then((d) => { if (d.success && d.config) setSpacingConfig(d.config) })
      .catch(() => {})
  }, [])

  React.useEffect(() => {
    getLocationsSummary().then(setLocations)
  }, [])

  React.useEffect(() => {
    fetch(`/api/docs-context?cb=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data: DocsContextResponse) => {
        if (data?.success) {
          setDocsContext(data)
        }
      })
      .catch(() => {
        setDocsContext(null)
      })
  }, [])

  React.useEffect(() => {
    if (!selectedLocation) {
      setSelectedEvents(null)
      return
    }
    setSelectedEvents(null)
    setEventsLoading(true)
    getLocationEvents(selectedLocation.aggregate.locationFile)
      .then(setSelectedEvents)
      .finally(() => setEventsLoading(false))
  }, [selectedLocation])

  const [config, setConfig] = React.useState<{
    branding: { appName: string; logo?: string; tabTitle?: string }
    mainMenuItems: RenderedMenuItem[]
    sidebarSections: { groupLabel?: string; items: RenderedMenuItem[] }[]
    sidebarFooter: { showUpgradeCard: boolean; showPlaceholder: boolean; upgradeCard?: UpgradeCardInfo }
  } | null>(null)
  const [loading, setLoading] = React.useState(true)

  // Load config from file on mount
  React.useEffect(() => {
    fetch("/api/sidebar-config")
      .then((res) => res.json())
      .then((data) => {
        let parsed: SidebarConfig
        if (data.success && data.config) {
          console.log("Loaded config:", {
            appName: data.config.appName,
            mainMenuItemsCount: data.config.mainMenuItems?.length || 0,
            sidebarSectionsCount: data.config.sidebarSections?.length || 0,
          })
          parsed = parseConfigFile(data.config)
        } else {
          console.warn("Failed to load config, using defaults")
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
            upgradeCard: {
              title: "Upgrade Your Plan",
              currentUsage: "10.4GB",
              totalCapacity: "15GB",
              progressPercentage: 70,
              ctaLabel: "Upgrade Now",
              ctaHref: "#",
            },
          },
        })
        
        // Update document title if tabTitle is set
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
            upgradeCard: {
              title: "Upgrade Your Plan",
              currentUsage: "10.4GB",
              totalCapacity: "15GB",
              progressPercentage: 70,
              ctaLabel: "Upgrade Now",
              ctaHref: "#",
            },
          },
        })
        setLoading(false)
      })
  }, [])

  if (!sessionChecked) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <VendorLoginScreen
        onLogin={() => {
          setIsAuthenticated(true)
        }}
        title="Store Delivery Dwell Time"
        subtitle=""
        defaultEmail="demo@prosera.io"
        footer="Powered by BluePilot™"
        logoSrc={loginLogo}
        logoAlt="Store Delivery Dwell Time"
      />
    )
  }

  if (loading || !config) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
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
            {/* Main menu (no group label) */}
              <SidebarGroupedMenuItems data={config.mainMenuItems} />
            
            {/* Sections with group labels */}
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
              {config.sidebarFooter.showUpgradeCard && config.sidebarFooter.upgradeCard ? (
                <div className="flex flex-col gap-4 overflow-hidden rounded-md border p-4">
                  <p className="truncate text-xl font-semibold">{config.sidebarFooter.upgradeCard.title}</p>
                  <p className="text-sidebar-foreground/70 truncate text-sm">
                    <span className="text-base font-medium">{config.sidebarFooter.upgradeCard.currentUsage}</span> of {config.sidebarFooter.upgradeCard.totalCapacity}
                  </p>
                  <Progress value={config.sidebarFooter.upgradeCard.progressPercentage} className="h-2" />
                  <Button className="truncate" asChild>
                    <a href={config.sidebarFooter.upgradeCard.ctaHref}>{config.sidebarFooter.upgradeCard.ctaLabel}</a>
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

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-14 sm:px-6 sm:pb-20">
            <User00DwellHeader />
            <div className={`w-full ${spacingConfig.betweenComponents}`}>
              <div className={spacingConfig.componentToTitle}>
                <User00DwellKpiStrip locations={locations} />
              </div>
              <User00DwellAnalysisBox />
              <User00DwellWallOfShame
                locations={locations}
                selectedDepot={selectedDepot}
                onSelectLocation={setSelectedDepot}
                events={selectedEvents}
                eventsLoading={eventsLoading}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Severity:</span>
                {CATEGORY_ORDER.map((cat) => (
                  <Badge
                    key={cat}
                    className={cn("border-0 text-[10px] px-1.5 py-0", CATEGORY_COLORS[cat].badge)}
                  >
                    {cat}
                  </Badge>
                ))}
              </div>
              <div className={spacingConfig.componentToFooter} />
            </div>
          </main>

          <RightRail
            expanded={rightRailExpanded}
            onToggle={() => setRightRailExpanded((e) => !e)}
            activeSection={rightRailSection}
            onSectionChange={setRightRailSection}
            ask={
              <AskSection
                askInput={askInput}
                setAskInput={setAskInput}
                conversationHistory={conversationHistory}
                onAddMessage={handleAddRailMessage}
                onUpdateMessage={handleUpdateRailMessage}
                onMarkMessageTyping={handleMarkRailMessageTyping}
                onMessageAction={handleRailMessageAction}
                askResponse={askResponse}
                setAskResponse={setAskResponse}
                generateAskResponse={generateAskResponseStub}
                quickPrompts={rightRailQuickPrompts}
              />
            }
            mail={<MailSection />}
          />

          <footer className="mt-auto shrink-0 border-t border-border bg-card">
            <div
              className={cn(
                "mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pt-4 max-lg:flex-col sm:px-6",
                "pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] sm:pb-[max(3rem,env(safe-area-inset-bottom,0px))]"
              )}
            >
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

              {/* Social media icons - hidden for demo */}
              {/* <div className="text-muted-foreground *:hover:text-primary flex items-center gap-5">
                <a href="#">
                  <FacebookIcon className="size-4" />
                </a>
                <a href="#">
                  <InstagramIcon className="size-4" />
                </a>
                <a href="#">
                  <GithubIcon className="size-4" />
                </a>
                <a href="#">
                  <TwitterIcon className="size-4" />
                </a>
              </div> */}
            </div>
          </footer>
        </div>
      </SidebarProvider>
    </div>
  )
}

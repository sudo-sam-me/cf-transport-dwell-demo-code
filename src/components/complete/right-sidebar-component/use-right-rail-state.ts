"use client"

import { useState } from "react"
import type { RailSectionKey } from "./types"

/**
 * Default initial state for the RightRail: collapsed, no section selected.
 * Consumers use this hook so initial behavior is defined in the component
 * area rather than in each page.
 */
const DEFAULT_EXPANDED = false
const DEFAULT_ACTIVE_SECTION: RailSectionKey | null = null

/**
 * Hook that provides RightRail UI state with the correct load defaults:
 * - expanded: false (rail starts collapsed)
 * - activeSection: null (no section selected)
 *
 * Use this in layouts/pages that render RightRail so initial state is
 * consistent and owned by the component package.
 */
export function useRightRailState() {
  const [expanded, setExpanded] = useState(DEFAULT_EXPANDED)
  const [activeSection, setActiveSection] = useState<RailSectionKey | null>(
    DEFAULT_ACTIVE_SECTION
  )
  return {
    expanded,
    setExpanded,
    activeSection,
    setActiveSection,
  }
}

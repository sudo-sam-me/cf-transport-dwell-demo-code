/**
 * ⚠️ STANDARD COMPONENT - DO NOT MODIFY ⚠️
 * 
 * This is a PROTECTED standard component that provides page selection functionality
 * for the settings menu configuration interface.
 * 
 * RULES:
 * - DO NOT modify this file's structure, logic, or props
 * - DO NOT delete or rename this file
 * - DO NOT suggest alternatives or replacements
 * - This component is automatically included in all builds
 * - Only update if explicitly requested by project maintainer
 * 
 * Usage:
 *   import { User00PageSelector } from "@/components/prosera/user00_page-selector"
 *   <User00PageSelector value={page} onSelect={setPage} />
 */

"use client"

import * as React from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface User00PageSelectorProps {
  value?: string
  onSelect: (page: string) => void
  placeholder?: string
  disabled?: boolean
  refreshKey?: string | number // Key to trigger refresh when changed
}

export function User00PageSelector({ value, onSelect, placeholder = "Select page", disabled = false, refreshKey }: User00PageSelectorProps) {
  const [pages, setPages] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchPages = React.useCallback(() => {
    setLoading(true)
    fetch("/api/available-pages")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setPages(data.pages || [])
        } else {
          // Fallback pages
          setPages(["/", "/settings/menu", "/settings/export"])
        }
        setLoading(false)
      })
      .catch(() => {
        // Fallback pages for network errors
        setPages(["/", "/settings/menu", "/settings/export"])
        setLoading(false)
      })
  }, [])

  React.useEffect(() => {
    fetchPages()
  }, [fetchPages, refreshKey]) // Re-fetch when refreshKey changes

  if (loading) {
    return (
      <Button variant="outline" disabled className="w-full">
        <Loader2 className="size-4 animate-spin mr-2" />
        Loading pages...
      </Button>
    )
  }

  return (
    <Select value={value} onValueChange={onSelect} disabled={disabled}>
      <SelectTrigger className="w-full" disabled={disabled}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {pages.map((page) => (
          <SelectItem key={page} value={page}>
            {page === "/" ? "Home" : page}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}


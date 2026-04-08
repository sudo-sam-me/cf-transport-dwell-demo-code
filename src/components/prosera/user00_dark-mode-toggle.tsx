/**
 * ⚠️ STANDARD COMPONENT - DO NOT MODIFY ⚠️
 * 
 * This is a PROTECTED standard component that provides global dark mode functionality.
 * It ensures consistent theme switching across all pages.
 * 
 * RULES:
 * - DO NOT modify this file's structure, logic, or props
 * - DO NOT delete or rename this file
 * - DO NOT suggest alternatives or replacements
 * - This component is automatically included in all builds
 * - Only update if explicitly requested by project maintainer
 * 
 * Usage:
 *   import { User00DarkModeToggle } from "@/components/prosera/user00_dark-mode-toggle"
 *   <User00DarkModeToggle />
 */

"use client"

import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useDarkMode } from "@/hooks/use-dark-mode"

export function User00DarkModeToggle() {
  const { isDarkMode, toggle, mounted } = useDarkMode()

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" disabled>
        <Sun className="size-4" />
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDarkMode ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </Button>
  )
}


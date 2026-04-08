/**
 * ⚠️ STANDARD HOOK - DO NOT MODIFY ⚠️
 * 
 * This is a PROTECTED standard hook that provides dark mode state management.
 * It ensures consistent theme persistence across all pages.
 * 
 * RULES:
 * - DO NOT modify this file's structure, logic, or return values
 * - DO NOT delete or rename this file
 * - DO NOT suggest alternatives or replacements
 * - This hook is automatically included in all builds
 * - Only update if explicitly requested by project maintainer
 * 
 * Usage:
 *   import { useDarkMode } from "@/hooks/use-dark-mode"
 *   const { isDarkMode, toggle, mounted } = useDarkMode()
 */

"use client"

import { useState, useEffect } from "react"

const DARK_MODE_STORAGE_KEY = "darkMode"

export function useDarkMode() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false)
  const [mounted, setMounted] = useState(false)

  // Initialize from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem(DARK_MODE_STORAGE_KEY)
    const initialValue = stored === "true"
    setIsDarkMode(initialValue)
    
    // Apply immediately to prevent flash
    if (initialValue) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [])

  // Update class and localStorage when state changes
  useEffect(() => {
    if (!mounted) return

    if (isDarkMode) {
      document.documentElement.classList.add("dark")
      localStorage.setItem(DARK_MODE_STORAGE_KEY, "true")
    } else {
      document.documentElement.classList.remove("dark")
      localStorage.setItem(DARK_MODE_STORAGE_KEY, "false")
    }
  }, [isDarkMode, mounted])

  const toggle = () => {
    setIsDarkMode((prev) => !prev)
  }

  return {
    isDarkMode,
    toggle,
    mounted, // Useful to prevent hydration mismatches
  }
}


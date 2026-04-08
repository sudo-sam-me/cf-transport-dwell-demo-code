"use client"

import { useRightRailContext } from "./context"
import type { RightRailContextData } from "./context"
import { useCallback, useRef, useEffect } from "react"

/**
 * Hook for pages to provide context data to the RightRail sidebar.
 * Use setContext to push Ask/Mail section data and control auto-expand.
 * Use only inside RightRailProvider.
 *
 * @example
 * const { setContext } = useRightRail()
 *
 * // When import completes, open rail on Ask section
 * setContext({
 *   importComplete: true,
 *   selectedLocation: location,
 *   autoExpand: true,
 *   defaultSection: "ask"
 * })
 *
 * // Clear when leaving page
 * setContext(null)
 */
export function useRightRail() {
  const { context, setContext } = useRightRailContext()
  const contextRef = useRef(context)

  useEffect(() => {
    contextRef.current = context
  }, [context])

  const updateContext = useCallback(
    (updates: Partial<RightRailContextData> | null) => {
      if (updates === null) {
        setContext(null)
      } else {
        setContext({
          ...contextRef.current,
          ...updates,
        })
      }
    },
    [setContext]
  )

  return {
    context,
    setContext: updateContext,
  }
}

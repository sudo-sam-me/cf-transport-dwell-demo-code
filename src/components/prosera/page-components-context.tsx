/**
 * Page Components Context
 * Provides access to locally imported page components
 */

"use client"

import { createContext, useContext, type ReactNode } from "react"

interface PageComponentsContextValue {
  components: Map<string, React.ComponentType<any>>
}

const PageComponentsContext = createContext<PageComponentsContextValue | null>(null)

export function PageComponentsProvider({
  children,
  components,
}: {
  children: ReactNode
  components: Map<string, React.ComponentType<any>>
}) {
  return (
    <PageComponentsContext.Provider value={{ components }}>
      {children}
    </PageComponentsContext.Provider>
  )
}

export function usePageComponentsContext() {
  const context = useContext(PageComponentsContext)
  return context
}

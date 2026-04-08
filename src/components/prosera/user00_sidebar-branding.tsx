/**
 * ⚠️ STANDARD COMPONENT - DO NOT MODIFY ⚠️
 * 
 * This is a PROTECTED standard component that provides core sidebar branding functionality.
 * It ensures consistent logo and app name display across all pages.
 * 
 * RULES:
 * - DO NOT modify this file's structure, logic, or props
 * - DO NOT delete or rename this file
 * - DO NOT suggest alternatives or replacements
 * - This component is automatically included in all builds
 * - Only update if explicitly requested by project maintainer
 * 
 * Usage:
 *   import { User00SidebarBranding } from "@/components/prosera/user00_sidebar-branding"
 *   <User00SidebarBranding href="/" />
 */

"use client"

import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { sidebarBranding } from "@/config/sidebar-menu"

interface User00SidebarBrandingProps {
  href?: string
  className?: string
  logo?: string // Optional: if provided, use this instead of sidebarBranding.logo
  appName?: string // Optional: if provided, use this instead of sidebarBranding.appName
}

export function User00SidebarBranding({ 
  href = "/", 
  className = "gap-2.5 !bg-transparent [&>svg]:size-8 [&>span:last-child]:!truncate-none [&>a]:items-center",
  logo,
  appName,
}: User00SidebarBrandingProps) {
  const displayLogo = logo ?? sidebarBranding.logo
  const displayAppName = appName ?? sidebarBranding.appName
  
  return (
    <SidebarMenuItem>
      <SidebarMenuButton size="lg" className={className} asChild>
        <a href={href} className="flex items-center">
          {displayLogo ? (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-black/10 bg-white p-1 shadow-sm">
              <img
                src={`/assets/logo/${displayLogo}`}
                alt={displayAppName}
                className="h-full w-full object-contain"
              />
            </span>
          ) : (
            <span
              className="size-8 flex-shrink-0 rounded bg-primary border border-sidebar-border"
              aria-hidden
            />
          )}
          <span
            className="inline-block max-w-48 overflow-hidden text-base font-semibold transition-[max-width] duration-0 ease-in-out group-data-[collapsible=icon]:min-w-0 group-data-[collapsible=icon]:max-w-0"
            style={{ fontFamily: 'var(--font-barlow-next)' }}
          >
            {displayAppName}
          </span>
        </a>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}


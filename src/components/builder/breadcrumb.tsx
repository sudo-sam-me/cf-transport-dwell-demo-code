"use client"

/**
 * Breadcrumb navigation component. Renders a trail of links (parent → … → current page).
 *
 * Usage:
 *   import { User00Breadcrumb } from "@/components/builder/breadcrumb"
 *
 *   <User00Breadcrumb
 *     items={[
 *       { label: "Home", href: "/" },
 *       { label: "Section", href: "/section" },
 *       { label: "Current page" },   // no href = current page (plain text)
 *     ]}
 *   />
 *
 * - Pass items in order: first = top level, last = current page.
 * - Items with `href` render as links; items without `href` render as current page (bold text).
 * - Optional `className` is merged with the default nav styles.
 */

import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export interface User00BreadcrumbItem {
  /** Display label for the crumb */
  label: string
  /** If set, crumb is a link; if omitted, crumb is current page (plain text) */
  href?: string
}

interface User00BreadcrumbProps {
  /** Ordered list of crumbs (parent → … → current). Last item typically has no href. */
  items: User00BreadcrumbItem[]
  /** Optional extra class names for the <nav> element */
  className?: string
}

export function User00Breadcrumb({ items, className }: User00BreadcrumbProps) {
  if (items.length === 0) return null

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground",
        className
      )}
    >
      {items.map((item, i) => {
        const isLast = i === items.length - 1
        const isLink = item.href != null && item.href !== ""

        return (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && (
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            )}
            {isLink ? (
              <Link
                href={item.href!}
                className="hover:text-foreground transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-foreground font-medium">{item.label}</span>
            )}
          </span>
        )
      })}
    </nav>
  )
}

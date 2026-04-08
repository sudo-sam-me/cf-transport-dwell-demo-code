"use client"

import * as React from "react"
import { ChevronRightIcon, FolderIcon, FolderOpenIcon, FileTextIcon } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import type { FolderItem } from "@/components/prosera/user00_folder-tree-selector"

export type InclusionState = "all" | "none" | "some"

export interface IncludedExcludedTreeProps {
  items: FolderItem[]
  isIncluded: (path: string) => boolean
  onToggleIncluded: (path: string, included: boolean) => void
  className?: string
  defaultExpandedLevels?: number
}

interface TreeItemProps {
  item: FolderItem
  isIncluded: (path: string) => boolean
  onToggleIncluded: (path: string, included: boolean) => void
  level?: number
  defaultExpandedLevels?: number
}

/** For a directory: "all" = every descendant included, "none" = no descendant included, "some" = mixed. Only descendants count; the directory path itself is ignored. For a file: "all" or "none". */
function getInclusionState(item: FolderItem, isIncluded: (path: string) => boolean): InclusionState {
  if (item.type === "file" || !item.children?.length) {
    return isIncluded(item.path) ? "all" : "none"
  }
  let hasIncluded = false
  let hasExcluded = false
  function walk(node: FolderItem) {
    if (isIncluded(node.path)) hasIncluded = true
    else hasExcluded = true
    node.children?.forEach(walk)
  }
  item.children.forEach(walk)
  if (hasIncluded && hasExcluded) return "some"
  if (hasIncluded) return "all"
  return "none"
}

function IncludedExcludedTreeItem({
  item,
  isIncluded,
  onToggleIncluded,
  level = 0,
  defaultExpandedLevels = 2,
}: TreeItemProps) {
  const [isOpen, setIsOpen] = React.useState(level < defaultExpandedLevels)
  const hasChildren = item.children && item.children.length > 0
  const isDirectory = item.type === "directory" && hasChildren
  const state = getInclusionState(item, isIncluded)
  const included = state === "all"
  const excluded = state === "none"
  const partial = state === "some"
  const checkboxChecked = partial ? "indeterminate" : included

  const handleCheckboxChange = (checked: boolean | "indeterminate") => {
    onToggleIncluded(item.path, checked === true)
  }

  const tagLabel = partial ? "Partial" : included ? "Included" : "Excluded"
  const tagClassName = partial
    ? "bg-amber-500/20 text-amber-700 dark:text-amber-400"
    : included
      ? "bg-green-500/20 text-green-700 dark:text-green-400"
      : "bg-destructive/20 text-destructive"

  return (
    <div className="select-none">
      {isDirectory ? (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <div
            className="flex items-center gap-2 py-1.5 px-2 hover:bg-muted/50 rounded-md"
            style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
          >
            <CollapsibleTrigger className="flex items-center gap-1.5">
              <ChevronRightIcon className={cn("size-4 transition-transform duration-200", isOpen && "rotate-90")} />
              {isOpen ? <FolderOpenIcon className="size-4 text-primary" /> : <FolderIcon className="size-4 text-muted-foreground" />}
            </CollapsibleTrigger>
            <Checkbox checked={checkboxChecked} onCheckedChange={handleCheckboxChange} className="mr-1" />
            <span
              className={cn("text-sm flex-1 cursor-pointer", excluded && "text-muted-foreground line-through")}
              onClick={() => handleCheckboxChange(!included)}
            >
              {item.name}
            </span>
            <span className={cn("text-xs px-1.5 py-0.5 rounded shrink-0", tagClassName)}>
              {tagLabel}
            </span>
          </div>
          <CollapsibleContent>
            {item.children?.map((child) => (
              <IncludedExcludedTreeItem
                key={child.path}
                item={child}
                isIncluded={isIncluded}
                onToggleIncluded={onToggleIncluded}
                level={level + 1}
                defaultExpandedLevels={defaultExpandedLevels}
              />
            ))}
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <div
          className="flex items-center gap-2 py-1.5 px-2 hover:bg-muted/50 rounded-md"
          style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
        >
          {item.type === "directory" ? (
            <FolderIcon className="size-4 text-muted-foreground ml-5" />
          ) : (
            <FileTextIcon className="size-4 text-muted-foreground ml-5" />
          )}
          <Checkbox checked={included} onCheckedChange={handleCheckboxChange} className="mr-1" />
          <span
            className={cn("text-sm flex-1 cursor-pointer", excluded && "text-muted-foreground line-through")}
            onClick={() => handleCheckboxChange(!included)}
          >
            {item.name}
          </span>
          <span className={cn("text-xs px-1.5 py-0.5 rounded shrink-0", tagClassName)}>
            {tagLabel}
          </span>
        </div>
      )}
    </div>
  )
}

export function User00IncludedExcludedTree({
  items,
  isIncluded,
  onToggleIncluded,
  className,
  defaultExpandedLevels = 2,
}: IncludedExcludedTreeProps) {
  return (
    <div className={cn("space-y-1", className)}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No folders found</p>
      ) : (
        items.map((item) => (
          <IncludedExcludedTreeItem
            key={item.path}
            item={item}
            isIncluded={isIncluded}
            onToggleIncluded={onToggleIncluded}
            defaultExpandedLevels={defaultExpandedLevels}
          />
        ))
      )}
    </div>
  )
}

"use client"

import * as React from "react"
import { ChevronRightIcon, FolderIcon, FolderOpenIcon, FileTextIcon } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface FolderItem {
  name: string
  path: string
  type: "file" | "directory"
  children?: FolderItem[]
}

interface FolderTreeSelectorProps {
  items: FolderItem[]
  selectedPaths: Set<string>
  onSelectionChange: (selectedPaths: Set<string>) => void
  className?: string
  defaultExpandedLevels?: number
}

interface FolderTreeItemProps {
  item: FolderItem
  selectedPaths: Set<string>
  onToggle: (path: string) => void
  level?: number
  defaultExpandedLevels?: number
}

function FolderTreeItem({
  item,
  selectedPaths,
  onToggle,
  level = 0,
  defaultExpandedLevels = 2,
}: FolderTreeItemProps) {
  const [isOpen, setIsOpen] = React.useState(level < defaultExpandedLevels)
  const isSelected = selectedPaths.has(item.path)
  const hasChildren = item.children && item.children.length > 0

  const handleToggle = () => {
    onToggle(item.path)
  }

  return (
    <div className="select-none">
      {item.type === "directory" && hasChildren ? (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <div
            className="flex items-center gap-2 py-1.5 px-2 hover:bg-muted/50 rounded-md"
            style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
          >
            <CollapsibleTrigger className="flex items-center gap-1.5">
              <ChevronRightIcon className={cn(
                "size-4 transition-transform duration-200",
                isOpen && "rotate-90"
              )} />
              {isOpen ? (
                <FolderOpenIcon className="size-4 text-primary" />
              ) : (
                <FolderIcon className="size-4 text-muted-foreground" />
              )}
            </CollapsibleTrigger>
            <Checkbox
              checked={isSelected}
              onCheckedChange={handleToggle}
              className="mr-1"
            />
            <span className="text-sm flex-1 cursor-pointer" onClick={handleToggle}>{item.name}</span>
          </div>
          <CollapsibleContent>
            <div>
              {item.children?.map((child) => (
                <FolderTreeItem
                  key={child.path}
                  item={child}
                  selectedPaths={selectedPaths}
                  onToggle={onToggle}
                  level={level + 1}
                  defaultExpandedLevels={defaultExpandedLevels}
                />
              ))}
            </div>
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
          <Checkbox
            checked={isSelected}
            onCheckedChange={handleToggle}
            className="mr-1"
          />
          <span className="text-sm flex-1 cursor-pointer" onClick={handleToggle}>{item.name}</span>
        </div>
      )}
    </div>
  )
}

export function User00FolderTreeSelector({
  items,
  selectedPaths,
  onSelectionChange,
  className,
  defaultExpandedLevels = 2,
}: FolderTreeSelectorProps) {
  // Helper to get all paths recursively
  const getAllPaths = (items: FolderItem[]): string[] => {
    const paths: string[] = []
    const collectPaths = (items: FolderItem[]) => {
      items.forEach((item) => {
        paths.push(item.path)
        if (item.children) {
          collectPaths(item.children)
        }
      })
    }
    collectPaths(items)
    return paths
  }

  const handleTogglePath = (path: string) => {
    const newSelected = new Set(selectedPaths)
    
    // Helper to get all child paths recursively
    const getAllChildPaths = (items: FolderItem[], parentPath: string): string[] => {
      const childPaths: string[] = []
      
      // First, find the parent item in the tree
      const findParent = (items: FolderItem[]): FolderItem | null => {
        for (const item of items) {
          if (item.path === parentPath) {
            return item
          }
          if (item.children) {
            const found = findParent(item.children)
            if (found) return found
          }
        }
        return null
      }
      
      // Recursively collect all children of the parent item
      const collectChildren = (item: FolderItem) => {
        if (item.children) {
          item.children.forEach((child) => {
            childPaths.push(child.path)
            collectChildren(child)
          })
        }
      }
      
      const parentItem = findParent(items)
      if (parentItem) {
        collectChildren(parentItem)
      }
      
      return childPaths
    }
    
    if (newSelected.has(path)) {
      // Deselect parent and all children
      newSelected.delete(path)
      const childPaths = getAllChildPaths(items, path)
      childPaths.forEach((childPath) => newSelected.delete(childPath))
    } else {
      // Select parent and all children
      newSelected.add(path)
      const childPaths = getAllChildPaths(items, path)
      childPaths.forEach((childPath) => newSelected.add(childPath))
    }
    
    onSelectionChange(newSelected)
  }

  const handleSelectAll = () => {
    const allPaths = getAllPaths(items)
    onSelectionChange(new Set(allPaths))
  }

  const handleDeselectAll = () => {
    onSelectionChange(new Set())
  }

  return (
    <div className={cn("space-y-2", className)}>
      {/* Select All / Deselect All buttons */}
      <div className="flex gap-2 pb-2 border-b">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSelectAll}
          className="flex-1"
        >
          Select All
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDeselectAll}
          className="flex-1"
        >
          Deselect All
        </Button>
      </div>
      
      <div className="space-y-1">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No folders found</p>
        ) : (
          items.map((item) => (
            <FolderTreeItem
              key={item.path}
              item={item}
              selectedPaths={selectedPaths}
              onToggle={handleTogglePath}
              defaultExpandedLevels={defaultExpandedLevels}
            />
          ))
        )}
      </div>
    </div>
  )
}


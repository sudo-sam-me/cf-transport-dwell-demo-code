/**
 * ⚠️ STANDARD COMPONENT - DO NOT MODIFY ⚠️
 * 
 * This is a PROTECTED standard component that provides icon selection functionality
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
 *   import { User00IconPicker } from "@/components/prosera/user00_icon-picker"
 *   <User00IconPicker value={icon} onChange={setIcon} />
 */

"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import * as Icons from "lucide-react"

// Common lucide-react icons for the picker
const COMMON_ICONS = [
  "LayoutDashboard", "FileText", "Folder", "Users", "Settings", "Search", "Bell", "Mail",
  "Calendar", "Clock", "Star", "Heart", "Bookmark", "Tag", "Filter", "Grid", "List",
  "Home", "User", "Lock", "Unlock", "Eye", "EyeOff", "Edit", "Trash", "Plus", "Minus",
  "Check", "X", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "ChevronRight", "ChevronLeft",
  "ChevronUp", "ChevronDown", "MoreVertical", "MoreHorizontal", "Menu", "X", "Save",
  "Download", "Upload", "Share", "Copy", "Paste", "Cut", "Undo", "Redo", "Refresh",
  "Image", "Video", "Music", "File", "FolderOpen", "Archive", "Database", "Server",
  "Cloud", "Wifi", "Battery", "Power", "Activity", "BarChart", "LineChart", "PieChart",
  "TrendingUp", "TrendingDown", "DollarSign", "CreditCard", "ShoppingCart", "Package",
  "Truck", "MapPin", "Globe", "Link", "ExternalLink", "Info", "AlertCircle", "CheckCircle",
  "XCircle", "HelpCircle", "MessageCircle", "Phone", "Video", "Send", "Inbox", "Outbox",
] as const

interface User00IconPickerProps {
  value?: string
  onSelect: (iconName: string) => void
  trigger?: React.ReactNode
}

export function User00IconPicker({ value, onSelect, trigger }: User00IconPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  
  const IconComponent = value 
    ? (Icons as any)[`${value}Icon`] || (Icons as any)[value] || (Icons as any)[`${value.charAt(0).toUpperCase() + value.slice(1)}Icon`]
    : null
  
  const filteredIcons = COMMON_ICONS.filter(icon =>
    icon.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelect = (iconName: string) => {
    onSelect(iconName)
    setOpen(false)
    setSearch("")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="w-full justify-start">
            {IconComponent ? (
              <>
                <IconComponent className="size-4" />
                <span>{value}</span>
              </>
            ) : (
              <span>Select Icon</span>
            )}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Select Icon</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Search icons..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="grid grid-cols-8 gap-2 max-h-[60vh] overflow-y-auto">
            {filteredIcons.map((iconName) => {
              const Icon = (Icons as any)[`${iconName}Icon`] || (Icons as any)[iconName]
              if (!Icon) return null
              
              const isSelected = value === iconName
              
              return (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => handleSelect(iconName)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 p-3 rounded-md border transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    isSelected && "bg-primary text-primary-foreground border-primary"
                  )}
                  title={iconName}
                >
                  <Icon className="size-5" />
                  <span className="text-xs truncate w-full text-center">{iconName}</span>
                </button>
              )
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}


/**
 * Spacing Utilities
 * Convert between Tailwind classes and pixel values
 */

/**
 * Tailwind spacing scale mapping
 */
const TAILWIND_TO_PX: Record<string, number> = {
  '0': 0,
  'px': 1,
  '0.5': 2,
  '1': 4,
  '1.5': 6,
  '2': 8,
  '2.5': 10,
  '3': 12,
  '3.5': 14,
  '4': 16,
  '5': 20,
  '6': 24,
  '7': 28,
  '8': 32,
  '9': 36,
  '10': 40,
  '11': 44,
  '12': 48,
  '14': 56,
  '16': 64,
  '20': 80,
  '24': 96,
  '28': 112,
  '32': 128,
  '36': 144,
  '40': 160,
  '44': 176,
  '48': 192,
  '52': 208,
  '56': 224,
  '60': 240,
  '64': 256,
  '72': 288,
  '80': 320,
  '96': 384,
}

/**
 * Convert pixel value to Tailwind class
 */
export function pxToTailwind(px: number, prefix: string = ''): string {
  // Find closest Tailwind value
  const closest = Object.entries(TAILWIND_TO_PX).reduce((prev, [tw, pxValue]) => {
    const prevDiff = Math.abs(TAILWIND_TO_PX[prev[0]] - px)
    const currDiff = Math.abs(pxValue - px)
    return currDiff < prevDiff ? [tw, pxValue] : prev
  }, ['4', 16] as [string, number])

  return `${prefix}${closest[0]}`
}

/**
 * Convert Tailwind class to pixel value
 */
export function tailwindToPx(tailwind: string): number {
  // Extract number from Tailwind class (e.g., "mt-6" -> "6", "space-y-4" -> "4")
  const match = tailwind.match(/-(\d+)$/)
  if (match) {
    const value = match[1]
    return TAILWIND_TO_PX[value] || 16
  }
  
  // Handle special cases
  if (tailwind.includes('px')) {
    return 1
  }
  
  return 16 // Default
}

/**
 * Parse spacing value (can be Tailwind class or pixel value)
 * Returns Tailwind class with appropriate prefix
 */
export function parseSpacingValue(value: string, prefix: string = ''): string {
  // If it's already a Tailwind class, return it
  if (value.includes('-') && !value.includes('px')) {
    return value
  }
  
  // If it's a pixel value, convert to Tailwind
  const pxMatch = value.match(/(\d+)px/)
  if (pxMatch) {
    const px = parseInt(pxMatch[1], 10)
    return pxToTailwind(px, prefix)
  }
  
  // Default
  return value
}

/**
 * Get pixel value from spacing string (Tailwind or px)
 */
export function getSpacingPx(value: string): number {
  if (value.includes('px')) {
    const match = value.match(/(\d+)px/)
    return match ? parseInt(match[1], 10) : 16
  }
  return tailwindToPx(value)
}

/**
 * Format spacing value for display
 */
export function formatSpacingDisplay(value: string): string {
  if (value.includes('px')) {
    return value
  }
  const px = tailwindToPx(value)
  return `${value} (${px}px)`
}

/**
 * Get all valid pixel values from Tailwind spacing scale
 */
export function getValidPixelValues(): number[] {
  return Object.values(TAILWIND_TO_PX).filter((px, index, arr) => arr.indexOf(px) === index).sort((a, b) => a - b)
}

/**
 * Get Tailwind class from pixel value with prefix
 */
export function getTailwindClassFromPx(px: number, prefix: string): string {
  return pxToTailwind(px, prefix)
}

/**
 * Get pixel value index in valid values array
 */
export function getPixelValueIndex(px: number): number {
  const validValues = getValidPixelValues()
  // Find closest value
  const closest = validValues.reduce((prev, curr) => {
    return Math.abs(curr - px) < Math.abs(prev - px) ? curr : prev
  })
  return validValues.indexOf(closest)
}


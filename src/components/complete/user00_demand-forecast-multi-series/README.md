# User00 Demand Forecast Multi-Series Component

A fully reusable, modular demand forecast chart component that displays actual vs forecast demand over time with auto-detected period boundaries and configurable forecast calculation.

## Features

- **Auto-Detection**: Automatically detects period boundaries (historical, overlap, forecast-only) from data
- **Multi-Series Visualization**: Shows actual demand (solid line) and forecast demand (dotted line) with period-based rendering
- **Interactive Legend**: Toggle visibility of Actual, Forecast, and Safety Stock series
- **Pan-Zoom**: Date-based X-axis with pan and zoom functionality
- **Configurable Forecast**: Customize forecast calculation via configuration
- **Period-Based Shading**: Visual indicators for overlap and forecast-only periods
- **Safety Stock Reference**: Horizontal reference line showing safety stock level

## Installation

The component is located at:
```
/src/components/complete/user00_demand-forecast-multi-series/
```

## Basic Usage

```tsx
import { User00DemandForecastMultiSeries } from "@/components/complete/user00_demand-forecast-multi-series"

// Prepare your data
const demandData = [
  { date: new Date('2026-01-15'), demand: 1700 },
  { date: new Date('2026-01-22'), demand: 1750 },
  { date: new Date('2026-01-29'), demand: 1800 },
  { date: new Date('2026-02-05'), demand: 1825 },
  { date: new Date('2026-02-12'), demand: 1850 },
  { date: new Date('2026-02-19'), demand: 1875 },
  { date: new Date('2026-02-26'), demand: 1900 },
  { date: new Date('2026-03-04'), demand: 1925 },
]

// Use the component
<User00DemandForecastMultiSeries
  data={demandData}
  safetyStock={1500}
  title="Demand Forecast"
  description="8-week forecast horizon"
  isOpen={true}
/>
```

## Data Format

The component accepts a simple data structure:

```typescript
interface DemandDataPoint {
  date: Date | string  // Date object or ISO string (e.g., "2026-01-15")
  demand: number       // Demand value in units
}
```

### Example Data Formats

**Using Date objects:**
```tsx
const data = [
  { date: new Date('2026-01-15'), demand: 1700 },
  { date: new Date('2026-01-22'), demand: 1750 },
]
```

**Using ISO strings:**
```tsx
const data = [
  { date: '2026-01-15', demand: 1700 },
  { date: '2026-01-22', demand: 1750 },
]
```

**From API response:**
```tsx
// Transform API data to component format
const apiData = await fetch('/api/forecast').then(r => r.json())
const data = apiData.map(item => ({
  date: new Date(item.date),
  demand: item.demandUnits
}))
```

## Component Props

### Required Props

| Prop | Type | Description |
|------|------|-------------|
| `data` | `DemandDataPoint[]` | Array of demand data points with date and demand value |

### Optional Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | `false` | Whether the chart is expanded/visible |
| `onToggle` | `(isOpen: boolean) => void` | `undefined` | Callback when chart is expanded/collapsed |
| `title` | `string` | `"Demand Forecast"` | Chart title displayed in header |
| `description` | `string` | `undefined` | Chart description/subtitle |
| `safetyStock` | `number \| null` | `null` | Safety stock level (shown as horizontal reference line) |
| `forecastConfig` | `ForecastConfig` | `undefined` | Forecast calculation configuration (see below) |
| `periodBoundaries` | `{ splitPoint?, transitionPoint? }` | `undefined` | Manual period boundary overrides (auto-detected if not provided) |
| `className` | `string` | `undefined` | Additional CSS classes |

## Forecast Configuration

The `forecastConfig` prop allows you to customize how forecast values are calculated:

```typescript
interface ForecastConfig {
  multiplierRange?: {
    min: number  // Minimum multiplier (default: 0.92)
    max: number  // Maximum multiplier (default: 0.98)
  }
  dateOverrides?: {
    [dateString: string]: number  // Specific forecast values for dates
  }
}
```

### Example: Custom Multiplier Range

```tsx
<User00DemandForecastMultiSeries
  data={demandData}
  forecastConfig={{
    multiplierRange: {
      min: 0.95,  // Forecast will be 95-100% of actual
      max: 1.0
    }
  }}
/>
```

### Example: Date-Specific Overrides

```tsx
<User00DemandForecastMultiSeries
  data={demandData}
  forecastConfig={{
    multiplierRange: { min: 0.92, max: 0.98 },
    dateOverrides: {
      '2026-01-29': 1850,  // Specific value for Jan 29
      '2026-02-05': 1825,  // Specific value for Feb 5
      '01-29': 1850,       // Can also use MM-DD format
    }
  }}
/>
```

## Period Boundaries

The component automatically detects period boundaries from your data using statistical analysis. However, you can manually override them if needed:

```tsx
<User00DemandForecastMultiSeries
  data={demandData}
  periodBoundaries={{
    splitPoint: new Date('2026-01-29'),      // Historical -> Overlap
    transitionPoint: new Date('2026-02-19') // Overlap -> Forecast-only
  }}
/>
```

### Period Types

1. **Historical**: Before split point
   - Only actual demand is shown (solid blue line)
   - No forecast line

2. **Overlap**: Between split point and transition point
   - Both actual (solid blue) and forecast (dotted grey) lines are shown
   - Blue shaded area indicates overlap period

3. **Forecast-Only**: After transition point
   - Only forecast demand is shown (dotted grey line)
   - Grey shaded area indicates forecast-only period

## Advanced Usage

### With State Management

```tsx
const [isOpen, setIsOpen] = useState(false)
const [demandData, setDemandData] = useState<DemandDataPoint[]>([])

useEffect(() => {
  // Load data from API
  fetch('/api/forecast')
    .then(res => res.json())
    .then(data => {
      setDemandData(data.map(item => ({
        date: new Date(item.date),
        demand: item.demandUnits
      })))
    })
}, [])

<User00DemandForecastMultiSeries
  data={demandData}
  isOpen={isOpen}
  onToggle={setIsOpen}
  safetyStock={1500}
  title="Product Demand Forecast"
  description="8-week forecast horizon (2 weeks current + 6 weeks out)"
/>
```

### With Custom Forecast Calculation

```tsx
<User00DemandForecastMultiSeries
  data={demandData}
  forecastConfig={{
    multiplierRange: { min: 0.90, max: 0.95 },  // More conservative forecast
    dateOverrides: {
      '2026-01-29': 1850,
      '2026-02-05': 1825,
      '2026-02-12': 1825,
      '2026-02-19': 1875,
    }
  }}
  safetyStock={1500}
/>
```

### Transforming CSV Data

```tsx
import { transformToForecastDataPoints } from "@/app/warehouse/data/csv-data-transform"

// Load CSV data
const csvData = await loadCsvData()

// Transform to component format
const forecastData = transformToForecastDataPoints(csvData).map(point => ({
  date: point.date,
  demand: point.demand
}))

<User00DemandForecastMultiSeries
  data={forecastData}
  safetyStock={csvData[0]?.["Safety Stock"] ?? null}
/>
```

## Component Structure

```
user00_demand-forecast-multi-series/
├── user00_demand-forecast-multi-series.tsx  # Main component
├── types.ts                                  # TypeScript interfaces
├── utils/
│   ├── period-detection.ts                  # Auto-detection algorithm
│   ├── forecast-calculation.ts              # Configurable forecast calculation
│   └── data-transformation.ts               # Data transformation utilities
├── components/
│   └── legend.tsx                           # Interactive legend component
├── index.ts                                 # Public exports
└── README.md                                 # This file
```

## Exported Utilities

You can also import and use the utilities directly:

```tsx
import {
  autoDetectPeriodBoundaries,
  getPeriodForDate,
  calculateForecastFromActual,
  transformToMultiSeriesData,
} from "@/components/complete/user00_demand-forecast-multi-series"

// Auto-detect boundaries
const boundaries = autoDetectPeriodBoundaries(data)

// Get period for a date
const period = getPeriodForDate(new Date('2026-01-29'), boundaries)

// Calculate forecast
const forecast = calculateForecastFromActual(1000, new Date('2026-01-29'), {
  multiplierRange: { min: 0.95, max: 1.0 }
})

// Transform data
const transformed = transformToMultiSeriesData(data, boundaries, 1500, {
  multiplierRange: { min: 0.92, max: 0.98 }
})
```

## Styling

The component uses Tailwind CSS and theme tokens for styling. It automatically adapts to your theme:

- Colors: Uses `hsl(var(--foreground))`, `hsl(var(--border))`, etc.
- Spacing: Uses Tailwind spacing utilities
- Responsive: Chart container is fully responsive

## Accessibility

- Keyboard navigation for legend toggles
- ARIA labels for interactive elements
- Screen reader friendly tooltips
- Semantic HTML structure

## Error Handling

The component handles various error states:

- **Empty data**: Shows "No forecast data available" message
- **Invalid data**: Filters out invalid points and shows warning
- **Detection failure**: Shows "Unable to detect period boundaries" message
- **Empty viewport**: Shows "No data in current viewport" message

## Performance

- Uses `useMemo` for expensive calculations
- Viewport-aware data filtering
- Efficient period detection algorithm
- Optimized re-renders

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Requires ES6+ support
- Uses CSS Grid and Flexbox

## Examples

### Example 1: Basic Usage

```tsx
const data = [
  { date: '2026-01-15', demand: 1700 },
  { date: '2026-01-22', demand: 1750 },
  { date: '2026-01-29', demand: 1800 },
  { date: '2026-02-05', demand: 1825 },
  { date: '2026-02-12', demand: 1850 },
  { date: '2026-02-19', demand: 1875 },
  { date: '2026-02-26', demand: 1900 },
  { date: '2026-03-04', demand: 1925 },
]

<User00DemandForecastMultiSeries
  data={data}
  safetyStock={1500}
/>
```

### Example 2: With Configuration

```tsx
<User00DemandForecastMultiSeries
  data={data}
  safetyStock={1500}
  forecastConfig={{
    multiplierRange: { min: 0.95, max: 1.0 },
    dateOverrides: {
      '2026-01-29': 1850,
      '2026-02-05': 1825,
    }
  }}
  title="Product Demand Forecast"
  description="8-week forecast horizon"
  isOpen={true}
  onToggle={(open) => console.log('Chart toggled:', open)}
/>
```

### Example 3: Manual Boundaries

```tsx
<User00DemandForecastMultiSeries
  data={data}
  periodBoundaries={{
    splitPoint: new Date('2026-01-29'),
    transitionPoint: new Date('2026-02-19')
  }}
  safetyStock={1500}
/>
```

## Troubleshooting

### Period boundaries not detected

If auto-detection fails, provide manual boundaries:
```tsx
periodBoundaries={{
  splitPoint: new Date('2026-01-29'),
  transitionPoint: new Date('2026-02-19')
}}
```

### Forecast values not showing

Check that:
1. Data includes dates in overlap and forecast-only periods
2. `forecastConfig` is correctly configured
3. Data points have valid `demand` values

### Chart not rendering

Verify:
1. Data array is not empty
2. Dates are valid (Date objects or ISO strings)
3. Demand values are numbers

## Migration Guide

If you were using a previous version of this component:

1. **Update import path:**
   ```tsx
   // Old (if applicable)
   import { User00DemandForecastMultiSeries } from "@/components/custom/user00_demand-forecast-multi-series"
   
   // New
   import { User00DemandForecastMultiSeries } from "@/components/complete/user00_demand-forecast-multi-series"
   ```

2. **Update prop name:**
   ```tsx
   // Old
   <User00DemandForecastMultiSeries forecastData={data} />
   
   // New
   <User00DemandForecastMultiSeries data={data} />
   ```

3. **Remove `previousForecastData` prop** (no longer supported)

4. **Data format remains the same** - `{ date, demand }[]`

5. **Period boundaries are now auto-detected** - no need to manually configure unless you want to override

## License

This component is part of the Prosera Component Library.

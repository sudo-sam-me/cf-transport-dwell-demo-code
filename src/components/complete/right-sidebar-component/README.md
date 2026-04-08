# RightRail – Right sidebar component

Collapsible right sidebar with **Ask** and **Mail** sections, optional context for page → rail data flow, and full TypeScript types. Designed to be copied into another React/Next.js project.

---

## Features

- **Collapsible:** Toggle between slim icon strip (56px) and expanded panel (default 380px width, resizable).
- **Sections:** **Ask** (Q&A / conversation) and **Mail** (email composition). Section strip is driven by `constants.ts` (`RAIL_SECTIONS`).
- **Optional context:** Use `RightRailProvider` and `useRightRail()` so pages can push data into the rail and control auto-expand/default section.
- **Self-contained:** All logic, types, context, and hook live in this folder. Only external deps: UI primitives (button, tooltip, input, label, textarea, dialog) and `lucide-react`.

---

## Quick links

| Document | Purpose |
|----------|---------|
| **INTEGRATION.md** | Step-by-step integration into **another project** (copy, deps, paths, minimal usage, optional context). |
| **CONFIG.md** | Config & context API: `RightRailProps`, `RightRailContextData`, `RightRailProvider`, `useRightRail`, `useRightRailContext`, constants, types. |

---

## File structure

```
right-sidebar-component/
├── index.ts              # Barrel: RightRail, sections, context, hook, types
├── RightRail.tsx         # Main rail UI (expand/collapse, resize, section strip)
├── context.tsx           # RightRailProvider, useRightRailContext, RightRailContextData
├── use-right-rail.ts     # useRightRail (partial setContext for pages)
├── types.ts              # RightRailProps, RailSectionKey, ConversationMessage, etc.
├── constants.ts          # RAIL_SECTIONS, brand colors, sample data
├── helpers.ts            # Optional helpers (e.g. generateAskResponse, forecast, checklist)
├── README.md             # This file
├── CONFIG.md             # Config & context API reference
├── INTEGRATION.md        # Integration guide for another project
├── UsageExample.tsx      # Example usage (optional reference)
└── sections/
    ├── index.ts
    ├── AskSection.tsx    # Ask (conversation) section
    ├── MailSection.tsx   # Mail (email) section
    ├── ActivitySection.tsx
    ├── ChecklistSection.tsx
    ├── ForecastSection.tsx
    └── TrainingSection.tsx
```

The rail **props** only require **Ask** and **Mail** content (`ask` and `mail` as `React.ReactNode`). Other sections (Activity, Checklist, Forecast, Training) are available as components if you want to compose custom layouts; the default strip is Ask + Mail only (see `RAIL_SECTIONS` in `constants.ts`).

---

## Minimal usage

```tsx
import {
  RightRail,
  AskSection,
  MailSection,
} from "@/components/right-sidebar-component"
import type { RailSectionKey } from "@/components/right-sidebar-component"

// In your layout or page:
const [expanded, setExpanded] = useState(false)
const [activeSection, setActiveSection] = useState<RailSectionKey>(null)

<RightRail
  expanded={expanded}
  onToggle={() => setExpanded((e) => !e)}
  activeSection={activeSection}
  onSectionChange={setActiveSection}
  ask={<AskSection askInput={...} setAskInput={...} generateAskResponse={...} ... />}
  mail={<MailSection to={...} subject={...} body={...} onSend={...} />}
/>
```

Optional: wrap the app in `RightRailProvider` and use `useRightRail()` in pages to push context (e.g. auto-expand, default section, Ask/Mail data). See **CONFIG.md** and **INTEGRATION.md**.

---

## Dependencies

- **React** 18+
- **lucide-react** (icons)
- **UI components** (or equivalents): Button, Tooltip, Input, Label, Textarea, Dialog. The code imports from `@/components/ui`; adjust paths if your alias differs (see INTEGRATION.md).

---

## Exports (from `index.ts`)

- **Component:** `RightRail`
- **Sections:** `AskSection`, `MailSection`, `TrainingSection`, `ChecklistSection`, `ActivitySection`, `ForecastSection`
- **Context/hook:** `RightRailProvider`, `useRightRailContext`, `useRightRail`
- **Types:** `RightRailProps`, `RightRailContextData`, `RailSectionKey`, `ConversationMessage`, `MessageActionHandler`, and others (see `types.ts`)
- **Constants:** `RAIL_SECTIONS`, `CARREFOUR_*`, `DEFAULT_TRAINING_VIDEOS`, `CHECKLIST_ITEMS`
- **Helpers:** `generateAskResponse`, `generateForecastData`, `generateForecastExecSummary`, `generateChecklistItems`, `copyChecklistToClipboard`

---

## Integrating into another project

1. Copy the **entire** `right-sidebar-component` folder into your repo.
2. Install deps and fix import paths (`@/components/ui`, `@/lib/utils` if used).  
   → **INTEGRATION.md** has the exact steps and a checklist.
3. Use **CONFIG.md** for props, context shape, hooks, and constants when wiring the rail and optional context.

No build step required; it’s source-copy integration. For questions, start with **INTEGRATION.md** and **CONFIG.md**.

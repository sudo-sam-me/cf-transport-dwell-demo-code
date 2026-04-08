# RightRail – Integration Guide (Another Project)

This guide explains how to integrate the RightRail component into a **different** React/Next.js project. Follow the steps in order.

---

## Prerequisites

- React 18+ (and Next.js if you use it).
- A UI component set that provides: **Button**, **Tooltip**, **Input**, **Label**, **Textarea**, **Dialog** (or equivalent). The component uses patterns similar to shadcn/ui.
- **lucide-react** for icons.

---

## Step 1: Copy the package

Copy the **entire** `right-sidebar-component` folder into your project, for example:

```
your-project/
  src/
    components/
      right-sidebar-component/   ← paste the whole folder here
        index.ts
        context.tsx
        use-right-rail.ts
        RightRail.tsx
        types.ts
        constants.ts
        helpers.ts
        sections/
          index.ts
          AskSection.tsx
          MailSection.tsx
          ...
        README.md
        CONFIG.md
        INTEGRATION.md
```

Do **not** copy the app-level `contexts/right-rail-context.tsx` or `hooks/use-right-rail.ts` from the original repo; context and hook now live inside this folder and are exported from `index.ts`.

---

## Step 2: Install dependencies

```bash
npm install lucide-react
```

If you don’t already have Button, Tooltip, Input, Label, Textarea, Dialog (or equivalents), add them (e.g. shadcn/ui or your design system).

---

## Step 3: Fix import paths

The component imports UI from `@/components/ui`. In your project:

**Option A – You use `@/` for `src/`:**  
Ensure these files exist under your `src/components/ui/` (or adjust the alias):

- `button`
- `tooltip`
- `input`
- `label`
- `textarea`
- `dialog`

**Option B – Different alias (e.g. `~` or no alias):**  
Search under `right-sidebar-component` for `@/components/ui` and replace with your path (e.g. `~/components/ui` or `../../components/ui`). Files that need updating:

- `RightRail.tsx` → `@/components/ui/button`, `@/components/ui/tooltip`
- `sections/AskSection.tsx` → `@/components/ui/button`, `textarea`, `dialog`
- `sections/MailSection.tsx` → `@/components/ui/button`, `textarea`, `input`, `label`
- `sections/ActivitySection.tsx` → `@/components/ui/card`
- `sections/ChecklistSection.tsx` → `@/components/ui/button`
- `sections/TrainingSection.tsx` → `@/components/ui/button`

Also update the single import of `@/lib/utils` if present (e.g. `cn()`); point it to your utility or inline a small `cn` helper.

---

## Step 4: Minimal usage (no context)

You can use the rail without any context: the layout owns all state and passes content as props.

1. **Import** from your copy of the package:

```tsx
import {
  RightRail,
  AskSection,
  MailSection,
} from "@/components/right-sidebar-component"
import type { RailSectionKey } from "@/components/right-sidebar-component"
```

2. **State** in the layout (or page that renders the rail):

```tsx
const [expanded, setExpanded] = useState(false)
const [activeSection, setActiveSection] = useState<RailSectionKey>(null)

// Ask section state
const [askInput, setAskInput] = useState("")
const [askResponse, setAskResponse] = useState("")
const [askResponseRevealed, setAskResponseRevealed] = useState(0)

// Mail section state (optional)
const [mailTo, setMailTo] = useState("")
const [mailSubject, setMailSubject] = useState("")
const [mailBody, setMailBody] = useState("")
```

3. **Response generator** (replace with your logic or API):

```tsx
const generateAskResponse = useCallback((prompt: string) => {
  return `Response to: ${prompt}`
}, [])
```

4. **Render** RightRail with `ask` and `mail` as ReactNodes:

```tsx
<RightRail
  expanded={expanded}
  onToggle={() => setExpanded((e) => !e)}
  activeSection={activeSection}
  onSectionChange={(section) => setActiveSection(section)}
  ask={
    <AskSection
      askInput={askInput}
      setAskInput={setAskInput}
      askResponse={askResponse}
      setAskResponse={setAskResponse}
      askResponseRevealed={askResponseRevealed}
      generateAskResponse={generateAskResponse}
    />
  }
  mail={
    <MailSection
      to={mailTo}
      subject={mailSubject}
      body={mailBody}
      onSend={async (email) => {
        // your send logic
      }}
    />
  }
/>
```

5. **Position:** RightRail is `position: fixed` by default. Place it in your layout where you want the rail (e.g. next to main content). Ensure no parent has `overflow: hidden` if you want it to overlay.

---

## Step 5: Optional – use context (page → rail data)

Use this when **pages** need to drive the rail (e.g. “after import, open Ask and pre-fill something”).

1. **Wrap the app** (or the subtree that contains both layout and pages) with `RightRailProvider`:

```tsx
import { RightRailProvider } from "@/components/right-sidebar-component"

// In your root layout or a layout that wraps both rail and page content
<RightRailProvider>
  <YourLayout>
    {children}
  </YourLayout>
</RightRailProvider>
```

2. **In the layout** that renders the RightRail, read context and build `ask`/`mail` from it (with fallbacks to local state when context is null):

```tsx
import {
  RightRail,
  AskSection,
  MailSection,
  useRightRailContext,
} from "@/components/right-sidebar-component"

function LayoutWithRail({ children }) {
  const { context } = useRightRailContext()
  const [expanded, setExpanded] = useState(false)
  const [activeSection, setActiveSection] = useState<RailSectionKey>(null)

  // Optional: auto-expand when context says so
  useEffect(() => {
    if (context?.autoExpand && context?.importComplete) {
      setExpanded(true)
      if (context.defaultSection) setActiveSection(context.defaultSection)
    }
  }, [context?.autoExpand, context?.importComplete, context?.defaultSection])

  const askNode = (
    <AskSection
      askInput={context?.askInput ?? localAskInput}
      setAskInput={context?.setAskInput ?? setLocalAskInput}
      conversationHistory={context?.conversationHistory}
      generateAskResponse={context?.generateAskResponse ?? defaultGenerateAskResponse}
      quickPrompts={context?.quickPrompts}
      // ... other props with context fallbacks
    />
  )

  const mailNode = (
    <MailSection
      to={context?.mailTo}
      subject={context?.mailSubject}
      body={context?.mailBody}
      onSend={context?.onSendEmail}
      emailTemplate={context?.emailTemplate}
    />
  )

  return (
    <>
      <main>{children}</main>
      <RightRail
        expanded={expanded}
        onToggle={() => setExpanded((e) => !e)}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        ask={askNode}
        mail={mailNode}
      />
    </>
  )
}
```

3. **In a page**, set context when something important happens (e.g. import done):

```tsx
import { useRightRail } from "@/components/right-sidebar-component"

function ImportPage() {
  const { setContext } = useRightRail()

  const handleImportComplete = () => {
    setContext({
      importComplete: true,
      selectedLocation: selectedLocationId,
      autoExpand: true,
      defaultSection: "ask",
    })
  }

  // When leaving the page, clear so the next page doesn’t reuse old data
  useEffect(() => {
    return () => setContext(null)
  }, [])

  return ( ... )
}
```

See **CONFIG.md** for the full `RightRailContextData` shape and hook details.

---

## Step 6: Customize (optional)

- **Brand colors:** Edit `constants.ts` (`CARREFOUR_*` or add your own).
- **Section labels/icons:** Edit `RAIL_SECTIONS` in `constants.ts`.
- **Position/size:** RightRail uses fixed positioning and resize logic; you can adjust classes or min/max width/height in `RightRail.tsx` to match your layout.

---

## Checklist

- [ ] Copied entire `right-sidebar-component` folder.
- [ ] Installed `lucide-react` and UI primitives (button, tooltip, input, label, textarea, dialog).
- [ ] Updated `@/components/ui` (and `@/lib/utils` if used) to match your project.
- [ ] Rendered `<RightRail ... />` with `ask` and optionally `mail` ReactNodes.
- [ ] (Optional) Wrapped app in `RightRailProvider` and used `useRightRail()` in pages to push context.

For config and context API details, see **CONFIG.md**. For an overview and file structure, see **README.md**.

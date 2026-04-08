# RightRail – Config & Context API Reference

This document describes the configuration and context API for the RightRail component. Use it when integrating into another project.

---

## 1. Component props (`RightRailProps`)

The RightRail is **fully controlled** by the parent. All state and content are passed in.

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `expanded` | `boolean` | Yes | Whether the rail is expanded (full panel) or collapsed (icon strip). |
| `onToggle` | `() => void` | Yes | Called when the user toggles expand/collapse. |
| `activeSection` | `"ask" \| "mail" \| null` | Yes | Which section is active. Use `null` when collapsed. |
| `onSectionChange` | `(section: "ask" \| "mail") => void` | Yes | Called when the user switches section (e.g. Ask → Mail). |
| `ask` | `React.ReactNode` | Yes | Content for the **Ask** section (e.g. `<AskSection ... />`). |
| `mail` | `React.ReactNode` | No | Content for the **Mail** section (e.g. `<MailSection ... />`). |
| `onContentHeightChange` | `(height: number) => void` | No | Called when the content area height changes (e.g. for layout). |

**Section keys:** The rail currently supports two sections: `"ask"` and `"mail"`. Section labels and icons are defined in `constants.ts` (`RAIL_SECTIONS`).

---

## 2. Context (optional): `RightRailProvider` and `RightRailContextData`

Context is **optional**. Use it when:

- Your **layout/frame** renders the RightRail and your **pages** need to push data into it (e.g. after an import, open the rail on Ask with pre-filled content).
- You want **auto-expand** or **default section** based on page state.

If you don’t use context, manage all state in the layout and pass `ask` and `mail` as props.

### 2.1 `RightRailProvider`

Wrap your app (or the part of the tree that contains both the rail and the pages that set context).

```tsx
import { RightRailProvider } from "@/components/right-sidebar-component"

export default function Layout({ children }) {
  return (
    <RightRailProvider>
      {children}
    </RightRailProvider>
  )
}
```

### 2.2 `RightRailContextData`

This is the shape of the object you pass to `setContext` (from `useRightRail()` or `useRightRailContext()`). All fields are optional.

| Field | Type | Description |
|-------|------|-------------|
| **Import / data status** | | |
| `importComplete` | `boolean` | e.g. “data import finished”. |
| `selectedLocation` | `string` | e.g. current location id/name. |
| `adjustments` | `unknown[]` | Optional list of adjustments. |
| `audits` | `unknown[]` | Optional list of audits. |
| **Ask section** | | |
| `askInput` | `string` | Current Ask input value. |
| `setAskInput` | `(value: string) => void` | Setter for Ask input. |
| `conversationHistory` | `ConversationMessage[]` | Chat messages for Ask. |
| `onAddMessage` | `(role, content, actions?, question?) => string` | Add a message; can return message id. |
| `onUpdateMessage` | `(messageId, updates) => void` | Update a message. |
| `onMarkMessageTyping` | `(messageId, isTyping) => void` | Typing indicator. |
| `onMessageAction` | `MessageActionHandler` | Handle action buttons on messages. |
| `generateAskResponse` | `(prompt: string) => string` | Generate reply for Ask (e.g. stub or LLM). |
| `quickPrompts` | `string[]` | Suggested quick prompts in Ask. |
| **Mail section** | | |
| `mailTo` | `string` | To field. |
| `mailSubject` | `string` | Subject. |
| `mailBody` | `string` | Body. |
| `emailTemplate` | `{ to, subject, body }` | Pre-filled template. |
| `onSendEmail` | `(email) => Promise<void>` | Send handler. |
| **Behavior** | | |
| `autoExpand` | `boolean` | If true, layout may auto-expand the rail when context is set. |
| `defaultSection` | `"ask" \| "mail" \| null` | Section to show when auto-expanding. |

Your **layout** reads this context and passes the relevant parts into `<AskSection />` and `<MailSection />` (e.g. `askInput`, `setAskInput`, `conversationHistory`, `generateAskResponse`, `mailTo`, `onSendEmail`, etc.).

---

## 3. Hooks

### 3.1 `useRightRailContext()`

Use **inside** `RightRailProvider`. Returns `{ context, setContext }`.

- **`context`**: Current `RightRailContextData \| null`.
- **`setContext`**: `(data: RightRailContextData | null) => void`. Set to `null` to clear.

**When to use:** In your layout/frame when building the `ask` and `mail` ReactNodes for `<RightRail />`.

### 3.2 `useRightRail()`

Use **inside** `RightRailProvider`. Returns `{ context, setContext }`.

- **`setContext`**: Accepts **partial** updates and merges with current context. Pass `null` to clear.

**When to use:** In **pages** that want to push data into the rail (e.g. after import: `setContext({ importComplete: true, autoExpand: true, defaultSection: "ask" })`).

```tsx
const { setContext } = useRightRail()

// On import complete
setContext({
  importComplete: true,
  selectedLocation: locationId,
  autoExpand: true,
  defaultSection: "ask",
})

// When leaving page
setContext(null)
```

---

## 4. Constants (`constants.ts`)

| Export | Description |
|--------|-------------|
| `RAIL_SECTIONS` | Array of `{ key, label, icon }` for the section strip (e.g. Ask, Mail). |
| `CARREFOUR_*` | Brand colors; change for your app. |
| `DEFAULT_TRAINING_VIDEOS` | Sample training videos (used by `TrainingSection` if you add it). |
| `CHECKLIST_ITEMS` | Sample checklist data (used by `ChecklistSection` if you add it). |

To change section labels or icons, edit `RAIL_SECTIONS` in `constants.ts`.

---

## 5. Types to import

```ts
import type {
  RightRailProps,
  RightRailContextData,
  RailSectionKey,
  ConversationMessage,
  MessageActionHandler,
} from "@/components/right-sidebar-component"
```

For Ask/Mail integration you typically need: `RightRailProps`, `RightRailContextData`, `RailSectionKey`, and optionally `ConversationMessage` and `MessageActionHandler` if you use the conversation API.

---

## 6. Data flow summary

**Without context:**  
Layout owns `expanded`, `activeSection`, Ask state, Mail state → passes everything as props to `<RightRail ask={...} mail={...} />`.

**With context:**  
- Layout wraps app in `RightRailProvider`, renders `<RightRail ask={...} mail={...} />`, and builds `ask`/`mail` from `useRightRailContext().context` (with fallbacks).  
- Pages call `useRightRail().setContext({ ... })` to push data and control auto-expand/default section; layout reacts to context and updates the section props.

See **INTEGRATION.md** for step-by-step integration into a new project.

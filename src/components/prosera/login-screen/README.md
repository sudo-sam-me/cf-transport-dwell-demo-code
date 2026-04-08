# Vendor login screen — implementation guide

This folder contains a **full-page, Carrefour-styled login UI** for prototypes (`VendorLoginScreen`). Use this document when porting the screen to another app or when asking an AI assistant to wire it up.

---

## What you get

- Centered layout on a navy gradient background  
- Circular logo badge, title, subtitle  
- Email and password fields, validation message, loading state on submit  
- Primary “Sign In” button (white on brand blue text)  
- Footer line (default: BluePilot · Carrefour Belgium)  
- **No real authentication** — the component calls `onLogin()` after a short delay; you connect real auth in the parent  

---

## Files to copy (minimum)

| Item | Required? | Notes |
|------|-----------|--------|
| **`vendor-login-screen.tsx`** | **Yes** | Single component file; this is the implementation. |
| **Logo asset** | **Yes for default behavior** | The component imports a default SVG. In this repo that file is **`src/assets/svg/products/carrefour-logo.svg`**. Either copy that SVG into your project and fix the import path inside `vendor-login-screen.tsx`, **or** keep your logo elsewhere and pass **`logoSrc`** from the parent so you can remove or replace the default import. |
| **Tailwind CSS** | **Yes** (for identical styling) | Styling is all utility classes. Your app needs Tailwind configured so those classes resolve. |
| **`@/` path alias** | **Only if you keep the default import** | The default logo import uses `@/assets/...`. Your `tsconfig` (or bundler) must define `@` → `src`, or change the import to a relative path. |

**Nothing else is required** from this codebase for the login screen itself: no shadcn components, no extra hooks, no i18n, no shell layout.

---

## Stack assumptions (this repo)

The component is written for:

- **React** (client component)
- **Next.js App Router** — `"use client"` and **`next/image`** for the logo
- **TypeScript**
- **Tailwind CSS**

If your target is not Next.js, an implementer must replace `next/image` with a normal `<img>` (or your design system’s image component) and drop `"use client"` if the framework does not use it.

---

## How to use in an app

1. Copy **`vendor-login-screen.tsx`** into your project (keep a sensible path, e.g. `components/vendor-login-screen.tsx`).
2. Ensure **Tailwind** is active for the files where this component lives.
3. Add the **logo** (copy `carrefour-logo.svg` or supply **`logoSrc`** via props).
4. Align the **default import path** for the logo with your repo structure, or use **`logoSrc`** only and remove the default import if you prefer.
5. Render the screen where the user should see login (e.g. when there is no session), and pass **`onLogin`** — e.g. set session state, call your auth API, then navigate.

---

## Props (contract for `VendorLoginScreen`)

| Prop | Role |
|------|------|
| **`onLogin`** | **Required.** Called after the built-in “signing in” delay when email and password are non-empty. Implement navigation or real auth here. |
| `title` | Main heading (default: VMI Vendor Portal). |
| `subtitle` | Line under the title (default: Vendor Performance Management). |
| `footer` | Small text under the form (default: Powered by BluePilot · Carrefour Belgium). |
| `defaultEmail` / `defaultPassword` | Initial field values (prototype defaults are prefilled). |
| `brandBlue` | Hex for primary button label color (default matches Carrefour blue). |
| `logoSrc` | Next.js static image import for the circular badge; overrides default asset when provided. |
| `logoAlt` | Alt text for the logo image. |

---

## Checklist for AI / human implementers

- [ ] `vendor-login-screen.tsx` is present and compiles.
- [ ] Tailwind includes this file (or equivalent styles if you rewrite classes).
- [ ] Logo: default SVG copied **or** `logoSrc` provided **or** import path updated.
- [ ] `@` alias works **or** imports are rewritten to relative paths.
- [ ] Next.js: `next/image` and SVG imports work with your config (or image usage is adapted).
- [ ] Parent supplies **`onLogin`** and handles auth/session/navigation.
- [ ] Understand that credentials are **not** sent anywhere by this component unless you add that logic.

---

## Related documentation in this repo

- Carrefour VPM prototype rules and behavior: **`.cursor/rules/carrefour-vpm.mdc`** (login is still a static prototype: state resets on full page refresh unless you add persistence).

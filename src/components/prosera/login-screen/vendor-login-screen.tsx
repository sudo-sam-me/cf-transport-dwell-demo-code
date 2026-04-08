"use client"

import * as React from "react"
import Image, { type StaticImageData } from "next/image"

import defaultLogoSvg from "@/assets/svg/products/genlogo.svg"

const DEFAULT_BRAND_BLUE = "#004F9A"

export type VendorLoginScreenProps = {
  onLogin: () => void
  /** Page title below the logo */
  title?: string
  /** Subtitle under the title */
  subtitle?: string
  /** Small footer line (e.g. attribution) */
  footer?: React.ReactNode
  /** Initial email field value */
  defaultEmail?: string
  /** Initial password field value */
  defaultPassword?: string
  /** Used for primary button text color */
  brandBlue?: string
  /** Logo shown in the circular badge */
  logoSrc?: StaticImageData
  logoAlt?: string
}

export function VendorLoginScreen({
  onLogin,
  title = "VMI Vendor Portal",
  subtitle = "Vendor Performance Management",
  footer = (
    <>
      Powered by BluePilot &nbsp;·&nbsp; Carrefour Belgium
    </>
  ),
  defaultEmail = "j.vandenberghe@roxane.be",
  defaultPassword = "••••••••",
  brandBlue = DEFAULT_BRAND_BLUE,
  logoSrc = defaultLogoSvg,
  logoAlt = "Carrefour",
}: VendorLoginScreenProps) {
  const [email, setEmail] = React.useState(defaultEmail)
  const [password, setPassword] = React.useState(defaultPassword)
  const [error, setError] = React.useState("")
  const [loading, setLoading] = React.useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError("Please enter your credentials")
      return
    }
    setError("")
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      onLogin()
    }, 800)
  }

  return (
    <div
      className="flex min-h-screen w-full items-center justify-center"
      style={{ background: "linear-gradient(135deg, #004F9A 0%, #003366 50%, #001a33 100%)" }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 h-[600px] w-[600px] rounded-full opacity-[0.07]"
          style={{ background: "radial-gradient(circle, white 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-20 -left-20 h-[400px] w-[400px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, white 0%, transparent 70%)" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[420px] px-6">
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className="h-20 w-20 rounded-full border-2 border-white/20 bg-white p-2 shadow-lg">
            <div className="relative h-full w-full">
              <Image src={logoSrc} alt={logoAlt} fill className="object-contain" />
            </div>
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-white/50">{subtitle}</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur-xl"
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="vendor-login-email"
                className="block text-xs font-medium uppercase tracking-wider text-white/60"
              >
                Email
              </label>
              <input
                id="vendor-login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@roxane.be"
                autoComplete="email"
                autoFocus
                className="w-full rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/40 focus:bg-white/15 focus:ring-1 focus:ring-white/20"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="vendor-login-password"
                className="block text-xs font-medium uppercase tracking-wider text-white/60"
              >
                Password
              </label>
              <input
                id="vendor-login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/40 focus:bg-white/15 focus:ring-1 focus:ring-white/20"
              />
            </div>

            {error ? <p className="text-xs text-red-300 text-center">{error}</p> : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold transition hover:bg-white/90 disabled:opacity-60"
              style={{ color: brandBlue }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
                    <path
                      d="M12 2a10 10 0 0 1 10 10"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                  Signing in…
                </span>
              ) : (
                "Sign In"
              )}
            </button>
          </div>
        </form>

        {footer ? (
          <p className="mt-6 text-center text-[11px] text-white/30">{footer}</p>
        ) : null}
      </div>
    </div>
  )
}

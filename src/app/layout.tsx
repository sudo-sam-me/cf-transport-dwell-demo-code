import type { Metadata } from "next"
import { Montserrat, Nunito, Fira_Code, Barlow } from "next/font/google"
import { readFile } from "fs/promises"
import { join } from "path"
import "./globals.css"
import { getErrorMessage } from "@/lib/error-utils"

const fontSans = Montserrat({
  subsets: ["latin"],
  variable: "--font-sans-next",
  display: "swap",
})

const fontSerif = Nunito({
  subsets: ["latin"],
  variable: "--font-serif-next",
  display: "swap",
})

const fontMono = Fira_Code({
  subsets: ["latin"],
  variable: "--font-mono-next",
  display: "swap",
})

const fontBarlow = Barlow({
  subsets: ["latin"],
  variable: "--font-barlow-next",
  weight: ["400", "500", "600", "700"],
  display: "swap",
})

async function getTabTitle(): Promise<string> {
  try {
    const configPath = join(process.cwd(), "src", "config", "sidebar-menu.ts")
    const content = await readFile(configPath, "utf-8")
    const tabTitleMatch = content.match(/tabTitle:\s*"([^"]+)"/)
    if (tabTitleMatch) {
      return tabTitleMatch[1]
    }
  } catch (error: unknown) {
    // If file doesn't exist or can't be read, use default
    console.error("Error reading sidebar config:", getErrorMessage(error))
  }
  return "Application Shell Demo"
}

async function getFavicon(): Promise<string | undefined> {
  try {
    const configPath = join(process.cwd(), "src", "config", "sidebar-menu.ts")
    const content = await readFile(configPath, "utf-8")
    const faviconMatch = content.match(/favicon:\s*"([^"]+)"/)
    if (faviconMatch) {
      return `/${faviconMatch[1]}`
    }
  } catch (error: unknown) {
    // If file doesn't exist or can't be read, return undefined
    console.error("Error reading favicon config:", getErrorMessage(error))
  }
  return undefined
}

export async function generateMetadata(): Promise<Metadata> {
  const title = await getTabTitle()
  const favicon = await getFavicon()
  
  const metadata: Metadata = {
    title,
    description: "Shadcn Studio demo",
  }
  
  if (favicon) {
    metadata.icons = {
      icon: favicon,
    }
  }
  
  return metadata
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable} ${fontBarlow.variable}`}
    >
      <body className="antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const darkMode = localStorage.getItem('darkMode');
                  if (darkMode === 'true') {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        {children}
      </body>
    </html>
  )
}

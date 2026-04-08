import { NextResponse } from "next/server"
import { readFile } from "fs/promises"
import { join } from "path"
import Papa from "papaparse"

const DOCS_DIR = join(process.cwd(), "docs", "data")

const DOC_FILES = [
  "Business Requirements Specifications_ Dwell Time Accuracy.md",
  "Export_description.xlsx - Type.csv",
  "Export_description.xlsx - Editeur.csv",
  "Export_description.xlsx - Enseigne.csv",
  "Export_description.xlsx - Unités.csv",
  "Export_description.xlsx - Code.csv",
  "Export_description.xlsx - Event.csv",
  "Export_description.xlsx - Description.csv",
] as const

type CsvSummary = {
  fileName: string
  headers: string[]
  rowCount: number
  sampleRows: Record<string, string>[]
}

function normalizeRecord(record: Record<string, unknown>): Record<string, string> {
  const output: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) {
    output[String(key)] = String(value ?? "").trim()
  }
  return output
}

function parseCsvSummary(fileName: string, content: string): CsvSummary {
  const parsed = Papa.parse<Record<string, unknown>>(content, {
    header: true,
    skipEmptyLines: true,
  })
  const rows = Array.isArray(parsed.data) ? parsed.data : []
  const normalizedRows = rows.map(normalizeRecord)
  const headers = parsed.meta.fields ?? Object.keys(normalizedRows[0] ?? {})

  return {
    fileName,
    headers,
    rowCount: normalizedRows.length,
    sampleRows: normalizedRows.slice(0, 50),
  }
}

export async function GET() {
  try {
    const markdownFile = DOC_FILES[0]
    const markdownPath = join(DOCS_DIR, markdownFile)
    const markdownContent = await readFile(markdownPath, "utf-8")
    const markdownLines = markdownContent.split("\n").map((line) => line.trim())
    const markdownSummary = markdownLines.filter(Boolean).slice(0, 120)

    const csvFiles = DOC_FILES.slice(1)
    const csvSummaries = await Promise.all(
      csvFiles.map(async (fileName) => {
        const filePath = join(DOCS_DIR, fileName)
        const fileContent = await readFile(filePath, "utf-8")
        return parseCsvSummary(fileName, fileContent)
      })
    )

    return NextResponse.json({
      success: true,
      markdown: {
        fileName: markdownFile,
        lineCount: markdownLines.length,
        excerpt: markdownSummary,
      },
      csv: csvSummaries,
      files: DOC_FILES,
    })
  } catch (error) {
    console.error("Error loading docs context:", error)
    return NextResponse.json(
      { success: false, error: "Failed to load docs context" },
      { status: 500 }
    )
  }
}


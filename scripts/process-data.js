const fs = require("fs");
const path = require("path");
const Papa = require("papaparse");
const {
  DEMO_DWELL_EVENT,
  rowUsesDwellSourceEvent,
  demoTypeDisplay,
  demoFlowCodeDisplay,
} = require("./demo-terminology");

const DOCS_DIR = path.join(__dirname, "..", "docs", "data");
const OUTPUT_DIR = path.join(__dirname, "..", "public", "data");
const LOCATIONS_DIR = path.join(OUTPUT_DIR, "locations");

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(LOCATIONS_DIR, { recursive: true });

function readCsv(filename) {
  const raw = fs.readFileSync(path.join(DOCS_DIR, filename), "utf-8");
  const result = Papa.parse(raw, { header: true, skipEmptyLines: true });
  return result.data;
}

function pct(str) {
  if (!str) return 0;
  return parseFloat(String(str).replace("%", "")) || 0;
}

function num(str) {
  if (!str || str === "") return 0;
  return parseFloat(str) || 0;
}

// ------------------------------------------------------------------
// 1. Reference Tables
// ------------------------------------------------------------------
console.log("Processing reference tables...");

const events = readCsv("Export_description.xlsx - Event.csv").map((r) => ({
  code: r.Event,
  meaningEN: r["Meaning (EN)"],
}));

const types = readCsv("Export_description.xlsx - Type.csv").map((r) => ({
  code: r.Type,
  descriptionEN: r["Description (EN)"],
}));

const brands = readCsv("Export_description.xlsx - Enseigne.csv").map((r) => ({
  code: r.Enseigne,
  description: r["Description EN/FR"],
}));

const codes = readCsv("Export_description.xlsx - Code.csv").map((r) => ({
  code: r.Code,
  meaningEN: r["Meaning (EN)"],
}));

const units = readCsv("Export_description.xlsx - Unités.csv").map((r) => ({
  code: r["Unités"],
  descriptionEN: r["Description (EN)"],
}));

const editors = readCsv("Export_description.xlsx - Editeur.csv").map((r) => ({
  code: r.Editeur,
  description: r["Description EN/FR"],
}));

const referenceTables = { events, types, brands, codes, units, editors };
fs.writeFileSync(
  path.join(OUTPUT_DIR, "reference-tables.json"),
  JSON.stringify(referenceTables, null, 2)
);
console.log("  -> reference-tables.json");

// ------------------------------------------------------------------
// 2. Wall of Shame (simple ranking)
// ------------------------------------------------------------------
console.log("Processing Wall of Shame...");
const wosRaw = readCsv("CK_Dwd_0316_Routes_Q4.2024 - Wall of shame - Sam.csv");
// The Wall of Shame CSV is already ordered "worst to best".
// Its ordering corresponds to the highest count of trips and critical deviations.
const wallOfShame = wosRaw
  .filter((r) => (r.Depot || "").trim() && (r.Depot || "").trim() !== "...")
  .map((r, csvIndex) => ({
    depot: String(r.Depot || "").trim(),
    totalTrips: num(r["Unique Trips for the Q4'2024"]),
    totalCritical: num(r["Total Critical Deviations for the Q4'2024"]),
    percentCritical: num(r["% Critical Deviations for the Q4'2024"]),
    deviationContext: String(r["Deviation Context"] || "").trim() || "None",
    csvIndex,
  }));
fs.writeFileSync(
  path.join(OUTPUT_DIR, "wall-of-shame.json"),
  JSON.stringify(wallOfShame, null, 2)
);
console.log(`  -> wall-of-shame.json (${wallOfShame.length} rows)`);

// Used to drive the Wall of Shame ordering + Deviation Context display.
const wallRankByDepot = new Map();
const deviationContextByDepot = new Map();
const wallTotalsByDepot = new Map();
for (let i = 0; i < wallOfShame.length; i++) {
  const row = wallOfShame[i];
  wallRankByDepot.set(row.depot, i + 1); // 1-based (worst -> best)
  deviationContextByDepot.set(row.depot, row.deviationContext);
  wallTotalsByDepot.set(row.depot, {
    totalTrips: row.totalTrips,
    totalCritical: row.totalCritical,
    percentCritical: row.percentCritical,
  });
}

// ------------------------------------------------------------------
// 3. Monthly Summary
// ------------------------------------------------------------------
console.log("Processing Monthly Summary...");
const monthlyRaw = readCsv(
  "CK_Dwd_0316_Routes_Q4.2024 - Monthly Summary - Sam.csv"
);

const MONTHS = ["2024-10", "2024-11", "2024-12"];

function createPlanActualBuckets() {
  const months = {};
  for (const month of MONTHS) {
    months[month] = { planned: 0, actual: 0 };
  }
  return {
    totalPlanned: 0,
    totalActual: 0,
    months,
  };
}

function parseMonthBlock(row, month) {
  return {
    month,
    tripCount: num(row[`${month} - Trip Count`]),
    criticalCount: num(row[`${month} - Critical Count`]),
    percentCritical: pct(row[`${month} - % Critical`]),
    highCount: num(row[`${month} - High Count`]),
    percentHigh: pct(row[`${month} - % High`]),
    mediumCount: num(row[`${month} - Medium Count`]),
    percentMedium: pct(row[`${month} - % Medium`]),
    slightlyAboveCount: num(row[`${month} - Slightly Above Count`]),
    percentSlightlyAbove: pct(row[`${month} - % Slightly Above`]),
    onTrackCount: num(row[`${month} - On Track Count`]),
    percentOnTrack: pct(row[`${month} - % On Track`]),
    structuralDeviation: (row[`${month} - Structural Deviation`] || "").trim().toUpperCase() === "YES",
    reasonContext: (row[`${month} - Reason Context`] || "").trim(),
  };
}

const monthlySummary = monthlyRaw
  .filter((r) => r.Depot && r.Depot.trim())
  .map((r) => {
    const depot = r.Depot.trim();
    const months = {};
    for (const m of MONTHS) {
      months[m] = parseMonthBlock(r, m);
    }
    return { depot, months };
  });

fs.writeFileSync(
  path.join(OUTPUT_DIR, "monthly-summary.json"),
  JSON.stringify(monthlySummary, null, 2)
);
console.log(`  -> monthly-summary.json (${monthlySummary.length} locations)`);

// ------------------------------------------------------------------
// 4. Weekday Summary
// ------------------------------------------------------------------
console.log("Processing Weekday Summary...");
const weekdayRaw = readCsv(
  "CK_Dwd_0316_Routes_Q4.2024 - Weekday Summary - Sam.csv"
);

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function parseWeekdayBlock(row, day) {
  return {
    day,
    tripCount: num(row[`${day} - Trip Count`]),
    criticalCount: num(row[`${day} - Critical Count`]),
    percentCritical: pct(row[`${day} - % Critical`]),
    highCount: num(row[`${day} - High Count`]),
    percentHigh: pct(row[`${day} - % High`]),
    mediumCount: num(row[`${day} - Medium Count`]),
    percentMedium: pct(row[`${day} - % Medium`]),
    slightlyAboveCount: num(row[`${day} - Slightly Above Count`]),
    percentSlightlyAbove: pct(row[`${day} - % Slightly Above`]),
    onTrackCount: num(row[`${day} - On Track Count`]),
    percentOnTrack: pct(row[`${day} - % On Track`]),
    structuralDeviation: (row[`${day} - Structural Deviation`] || "").trim().toUpperCase() === "YES",
    reasonContext: (row[`${day} - Reason Context`] || "").trim(),
  };
}

const weekdaySummary = weekdayRaw
  .filter((r) => r.Depot && r.Depot.trim())
  .map((r) => {
    const depot = r.Depot.trim();
    const days = {};
    for (const d of WEEKDAYS) {
      days[d] = parseWeekdayBlock(r, d);
    }
    return { depot, days };
  });

fs.writeFileSync(
  path.join(OUTPUT_DIR, "weekday-summary.json"),
  JSON.stringify(weekdaySummary, null, 2)
);
console.log(`  -> weekday-summary.json (${weekdaySummary.length} locations)`);

// ------------------------------------------------------------------
// 5. Deviation Summary -> per-location files + aggregate metrics
// ------------------------------------------------------------------
console.log("Processing Deviation Summary (large file, may take a moment)...");
const devRaw = fs.readFileSync(
  path.join(DOCS_DIR, "CK_Dwd_0316_Routes_Q4.2024 - Deviation Summary.csv"),
  "utf-8"
);
const devResult = Papa.parse(devRaw, { header: true, skipEmptyLines: true });
const devRows = devResult.data;
console.log(`  Total rows parsed: ${devRows.length}`);

// Global quarter metrics from raw deviation source.
const uniqueQuarterTrips = new Set();
const uniqueQuarterLulTrips = new Set();

const locationEvents = {};
const locationLostMinutes = {};
const locationMonthDeviations = {};
const locationMonthWeekdayTrips = {};
const locationMonthWeekdayCritTrips = {};
const locationPlanActual = {};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

for (const row of devRows) {
  const tripId = (row.Trip || "").trim();
  if (tripId) {
    uniqueQuarterTrips.add(tripId);
  }
  if (rowUsesDwellSourceEvent(row) && tripId) {
    // Distinct Trip IDs for dwell source event (see demo-terminology.js).
    uniqueQuarterLulTrips.add(tripId);
  }

  const depot = (row.Depot || "").trim();
  if (!depot) continue;

  // Dwell Time must be limited to dwell source-event rows only (UI maps to demo code LOD).
  // The precomputed Monthly/Weekday/Wall-of-Shame CSVs are already
  // generated from this same filtered raw data, so keeping them in sync
  // requires filtering the raw Deviation Summary here as well.
  if (!rowUsesDwellSourceEvent(row)) continue;

  const deviation = num(row.Deviation);
  const category = (row["Deviation Category"] || "").trim();

  if (!locationEvents[depot]) {
    locationEvents[depot] = [];
    locationLostMinutes[depot] = 0;
    locationPlanActual[depot] = createPlanActualBuckets();
  }

  const arrivalTime = row["Arrival time"] || "";
  let eventMonth = "";
  let eventWeekday = "";
  if (arrivalTime) {
    const date = new Date(arrivalTime);
    if (!isNaN(date.getTime())) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      eventMonth = `${y}-${m}`;
      eventWeekday = DAY_NAMES[date.getDay()];
    }
  }

  const event = {
    move: row.Move || "",
    trip: row.Trip || "",
    order: row.Order || "",
    sequence: num(row["Séq."]),
    event: row.Event || "",
    client: row.Client || "",
    code: row.Code || "",
    pieces: num(row.Pieces),
    unit: row.Unit || "",
    depot,
    brand: row.Brand || "",
    truck: row.Truck || "",
    editor: row.Editor || "",
    type: row.Type || "",
    trailer: row.Trailer || "",
    lbr: num(row.LBR),
    arrivalTime,
    departureTime: row["Departure time"] || "",
    km: num(row.KM),
    kmReal: num(row["KM réèl"]),
    condStandard: num(row["Cond. standard"]),
    condReal: num(row["Cond. réèlle"]),
    actStandard: num(row["Act. Standard"]),
    actReal: num(row["Act. Real"]),
    deviation,
    deviationCategory: category === "Very High" ? "Critical" : category,
  };

  locationEvents[depot].push(event);

  if (deviation > 0) {
    locationLostMinutes[depot] += deviation;
  }

  if (eventMonth && MONTHS.includes(eventMonth)) {
    if (!locationMonthDeviations[depot]) locationMonthDeviations[depot] = {};
    if (!locationMonthDeviations[depot][eventMonth]) locationMonthDeviations[depot][eventMonth] = { sum: 0, count: 0 };
    if (deviation > 0) {
      locationMonthDeviations[depot][eventMonth].sum += deviation;
      locationMonthDeviations[depot][eventMonth].count++;
      locationPlanActual[depot].months[eventMonth].planned += event.actStandard;
      locationPlanActual[depot].months[eventMonth].actual += event.actReal;
      locationPlanActual[depot].totalPlanned += event.actStandard;
      locationPlanActual[depot].totalActual += event.actReal;
    }

    if (eventWeekday && event.trip) {
      if (!locationMonthWeekdayTrips[depot]) locationMonthWeekdayTrips[depot] = {};
      if (!locationMonthWeekdayTrips[depot][eventMonth]) locationMonthWeekdayTrips[depot][eventMonth] = {};
      if (!locationMonthWeekdayTrips[depot][eventMonth][eventWeekday]) locationMonthWeekdayTrips[depot][eventMonth][eventWeekday] = new Set();
      locationMonthWeekdayTrips[depot][eventMonth][eventWeekday].add(event.trip);

      if (category === "Very High" || category === "Critical") {
        if (!locationMonthWeekdayCritTrips[depot]) locationMonthWeekdayCritTrips[depot] = {};
        if (!locationMonthWeekdayCritTrips[depot][eventMonth]) locationMonthWeekdayCritTrips[depot][eventMonth] = {};
        if (!locationMonthWeekdayCritTrips[depot][eventMonth][eventWeekday]) locationMonthWeekdayCritTrips[depot][eventMonth][eventWeekday] = new Set();
        locationMonthWeekdayCritTrips[depot][eventMonth][eventWeekday].add(event.trip);
      }
    }
  }
}

const locationKeys = Object.keys(locationEvents);
console.log(`  Unique locations: ${locationKeys.length}`);

for (const depot of locationKeys) {
  const safeFilename = depot.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json";
  fs.writeFileSync(
    path.join(LOCATIONS_DIR, safeFilename),
    JSON.stringify(locationEvents[depot])
  );
}
console.log(`  -> ${locationKeys.length} per-location files in locations/`);

const tripMetrics = {
  uniqueTripsQuarter: uniqueQuarterTrips.size,
  lulTripsQuarter: uniqueQuarterLulTrips.size,
};
fs.writeFileSync(
  path.join(OUTPUT_DIR, "trip-metrics.json"),
  JSON.stringify(tripMetrics, null, 2)
);
console.log(
  `  -> trip-metrics.json (unique: ${tripMetrics.uniqueTripsQuarter}, dwell source trips: ${tripMetrics.lulTripsQuarter})`
);

// ------------------------------------------------------------------
// 5b. Executive summary metrics (dwell source event only; aligned with dwell analytics)
// ------------------------------------------------------------------
function normalizeDeviationCategory(cat) {
  const c = String(cat || "").trim();
  if (c === "Very High") return "Critical";
  return c;
}

const typeLabelByCode = new Map(types.map((t) => [t.code, t.descriptionEN]));
const codeLabelByCode = new Map(codes.map((c) => [c.code, c.meaningEN]));

let excessiveDwellEvents = 0;
let criticalDwellEvents = 0;
let excessiveDwellMinutes = 0;
let criticalDwellMinutes = 0;

for (const row of devRows) {
  if (!rowUsesDwellSourceEvent(row)) continue;
  const cat = normalizeDeviationCategory(row["Deviation Category"]);
  const deviation = num(row.Deviation);
  const dm = deviation > 0 ? deviation : 0;
  if (cat === "Critical") {
    criticalDwellEvents++;
    criticalDwellMinutes += dm;
  } else if (
    cat === "High" ||
    cat === "Medium" ||
    cat === "Slightly Above"
  ) {
    excessiveDwellEvents++;
    excessiveDwellMinutes += dm;
  }
}

const storesAnalyzed = monthlySummary.length;

const critByMonth = MONTHS.map((m) =>
  monthlySummary.reduce((s, loc) => s + (loc.months[m]?.criticalCount ?? 0), 0)
);
const critOct = critByMonth[0] ?? 0;
const critDec = critByMonth[2] ?? 0;
let trendPhrase = "remained relatively stable";
if (critDec > critOct * 1.05) trendPhrase = "worsened progressively";
else if (critDec < critOct * 0.95) trendPhrase = "improved progressively";

const top10Depots = wallOfShame.slice(0, 10).map((r) => r.depot);

/** @type {Map<string, { count: number; minutes: number; kind: string }>} */
const dimAgg = new Map();
function bumpDim(key, kind, minutes) {
  if (!dimAgg.has(key)) {
    dimAgg.set(key, { count: 0, minutes: 0, kind });
  }
  const entry = dimAgg.get(key);
  entry.count++;
  entry.minutes += minutes;
}

for (const depot of top10Depots) {
  const evs = locationEvents[depot] || [];
  for (const ev of evs) {
    const dm = ev.deviation > 0 ? ev.deviation : 0;
    const t = (ev.type || "Unknown").trim();
    const c = (ev.code || "UNKNOWN").trim();
    bumpDim(`type:${t}`, "type", dm);
    bumpDim(`code:${c}`, "code", dm);
  }
}

const rankedDims = [...dimAgg.entries()]
  .sort((a, b) => b[1].minutes - a[1].minutes)
  .slice(0, 12);

const picked = [];
const seen = new Set();
for (const [key, stats] of rankedDims) {
  if (picked.length >= 5) break;
  const [kind, rawCode] = key.split(":");
  const dedupe = `${kind}:${rawCode}`;
  if (seen.has(dedupe)) continue;
  seen.add(dedupe);
  const displayCode =
    kind === "type"
      ? demoTypeDisplay(rawCode)
      : kind === "code"
        ? demoFlowCodeDisplay(rawCode)
        : rawCode;
  const label =
    kind === "type"
      ? typeLabelByCode.get(rawCode) || displayCode
      : codeLabelByCode.get(rawCode) || displayCode;
  picked.push({
    kind,
    code: displayCode,
    label,
    occurrences: stats.count,
    minutes: Math.round(stats.minutes * 100) / 100,
  });
}

while (picked.length < 5) {
  picked.push({
    kind: "type",
    code: "—",
    label: "Insufficient data",
    occurrences: 0,
    minutes: 0,
  });
}

function wordCount(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function shortenLabel(label, maxWords) {
  const parts = String(label || "")
    .replace(/\([^)]*\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return parts.slice(0, maxWords).join(" ") || "Unknown";
}

function buildInsightBullet(p) {
  const kindLabel = p.kind === "type" ? "Type" : "Code";
  const short = shortenLabel(p.label, 3);
  const mins = Math.round(p.minutes);
  let text = `${kindLabel} ${p.code} (${short}) occurred ${p.occurrences} times, ${mins} dwell minutes total.`;
  let wc = wordCount(text);
  while (wc > 12) {
    text = text.split(/\s/).slice(0, -1).join(" ");
    wc = wordCount(text);
  }
  while (wc < 9 && text.length > 0) {
    text += " across top ten stores.";
    wc = wordCount(text);
    if (wc > 12) {
      text = `${kindLabel} ${p.code} (${short}) occurred ${p.occurrences} times, ${mins} minutes.`;
      wc = wordCount(text);
      break;
    }
  }
  return text;
}

const insightBullets = picked.slice(0, 5).map(buildInsightBullet);

const timeFrame = "Q4 2024 (October–December)";
const sentence1 = `The time frame analyzed is ${timeFrame} (${DEMO_DWELL_EVENT} live unload/load events only); ${storesAnalyzed} stores were analyzed, with ${excessiveDwellEvents.toLocaleString()} aggregate excessive dwell deviation events and ${criticalDwellEvents.toLocaleString()} aggregate critical dwell deviation events.`;

const sentence2 = `Aggregate excessive dwell deviation minutes total ${Math.round(excessiveDwellMinutes).toLocaleString()} minutes, and aggregate critical dwell deviation minutes total ${Math.round(criticalDwellMinutes).toLocaleString()} minutes.`;

const topKind = picked[0]?.kind === "type" ? "transport type" : "flow code";
const topCode = picked[0]?.code || "leading";
const sentence3 = `Across the past three months, critical dwell activity ${trendPhrase} month over month; the Top 10 worst-performing stores share recurring ${topKind} patterns (for example ${topCode}) as a common denominator.`;

const sentence4 =
  "To minimize excess and critical dwell minutes network-wide, prioritize dock scheduling, carrier-type coaching, and weekly critical-minute reduction targets by depot.";

const executiveSummary = {
  overviewLabel: "Overview: Trends, Insights and Recommendations",
  overviewParagraph: [sentence1, sentence2, sentence3, sentence4],
  insightLabel: "Insight Example",
  insightBullets,
  meta: {
    storesAnalyzed,
    excessiveDwellDeviationEvents: excessiveDwellEvents,
    criticalDwellDeviationEvents: criticalDwellEvents,
    excessiveDwellDeviationMinutes: Math.round(excessiveDwellMinutes * 100) / 100,
    criticalDwellDeviationMinutes: Math.round(criticalDwellMinutes * 100) / 100,
    critByMonth,
  },
};

fs.writeFileSync(
  path.join(OUTPUT_DIR, "executive-summary-metrics.json"),
  JSON.stringify(executiveSummary, null, 2)
);
console.log("  -> executive-summary-metrics.json");

// ------------------------------------------------------------------
// 6. Build the main locations-summary.json with aggregates + ranking
// ------------------------------------------------------------------
console.log("Building locations-summary with aggregates and ranking...");

const monthlyMap = {};
for (const loc of monthlySummary) {
  monthlyMap[loc.depot] = loc.months;
}

const weekdayMap = {};
for (const loc of weekdaySummary) {
  weekdayMap[loc.depot] = loc.days;
}

const locationsSummary = [];
const planActualValidationErrors = [];

for (const loc of monthlySummary) {
  const depot = loc.depot;
  const months = loc.months;

  let totalTrips = 0;
  let totalCritical = 0;
  let totalHigh = 0;
  let totalMedium = 0;
  let totalSlightlyAbove = 0;
  let totalOnTrack = 0;
  let isStructural = false;
    // `structuralMonths` and `weekdayStructural` are used by the Wall of Shame
    // "Problem Type" badge (Monthly / Weekday / Monthly/Weekday).
    // They should follow Wall-of-Shame thresholds, not necessarily the
    // "Structural Deviation" YES/NO column.
    let structuralMonths = 0; // monthly critical threshold >= 50%
    let lastReasonContext = "None";

  for (const m of MONTHS) {
    const md = months[m];
    totalTrips += md.tripCount;
    totalCritical += md.criticalCount;
    totalHigh += md.highCount;
    totalMedium += md.mediumCount;
    totalSlightlyAbove += md.slightlyAboveCount;
    totalOnTrack += md.onTrackCount;
      // Keep `isStructural` and `lastReasonContext` aligned with the
      // "Structural Deviation" columns (used by other parts of the UI),
      // but compute `structuralMonths` from the Wall-of-Shame monthly threshold.
      if (md.structuralDeviation) {
        isStructural = true;
        if (md.reasonContext && md.reasonContext !== "None") {
          lastReasonContext = md.reasonContext;
        }
      }

      if ((md.percentCritical ?? 0) >= 50) {
        structuralMonths++;
      }

    const mDev = locationMonthDeviations[depot]?.[m];
    md.lostMinutes = mDev ? Math.round(mDev.sum * 100) / 100 : 0;
    md.avgDeviation = mDev && mDev.count > 0 ? Math.round((mDev.sum / mDev.count) * 100) / 100 : 0;
    md.totalPlanned = locationPlanActual[depot]?.months[m]?.planned || 0;
    md.totalActual = locationPlanActual[depot]?.months[m]?.actual || 0;

    const mWeekdays = locationMonthWeekdayTrips[depot]?.[m];
    const mWeekdaysCrit = locationMonthWeekdayCritTrips[depot]?.[m];
    let wdCriticalTrips = 0;
    if (mWeekdays) {
      for (const day of Object.keys(mWeekdays)) {
        const totalDayTrips = mWeekdays[day].size;
        const critDayTrips = mWeekdaysCrit?.[day]?.size || 0;
        const pctCrit = totalDayTrips > 0 ? (critDayTrips / totalDayTrips) * 100 : 0;
        if (pctCrit >= 75) {
          wdCriticalTrips += critDayTrips;
        }
      }
    }
    md.weekdayCriticalTrips = wdCriticalTrips;
  }

  const weekdayStructuralDeviation =
    weekdayMap[depot]
      ? Object.values(weekdayMap[depot]).some((d) => d.structuralDeviation)
      : false;

  // Wall-of-Shame weekday pattern: any weekday reaching >= 75% critical in any month.
  const weekdayCriticalPattern = MONTHS.some((m) => (months[m]?.weekdayCriticalTrips ?? 0) > 0);

  if (weekdayStructuralDeviation && !isStructural) {
    isStructural = true;
    const weekdayData = weekdayMap[depot];
    for (const d of WEEKDAYS) {
      if (weekdayData[d] && weekdayData[d].structuralDeviation && weekdayData[d].reasonContext !== "None") {
        lastReasonContext = weekdayData[d].reasonContext;
        break;
      }
    }
  }

  const computedPercentCritical = totalTrips > 0 ? (totalCritical / totalTrips) * 100 : 0;

  // Override Wall of Shame displayed metrics with the exact values from the
  // Wall of Shame CSV ("Unique Trips for the Q4'2024" and
  // "Total Critical Deviations for the Q4'2024").
  const wallTotals = wallTotalsByDepot.get(depot);
  const percentCritical = wallTotals
    ? wallTotals.percentCritical
    : computedPercentCritical;
  if (wallTotals) {
    totalTrips = wallTotals.totalTrips;
    totalCritical = wallTotals.totalCritical;
  }

  const lostMinutes = locationLostMinutes[depot] || 0;
  const lostHours = Math.round((lostMinutes / 60) * 100) / 100;
  const totalPlanned = locationPlanActual[depot]?.totalPlanned || 0;
  const totalActual = locationPlanActual[depot]?.totalActual || 0;
  const monthlyPlannedTotal = MONTHS.reduce(
    (sum, month) => sum + (months[month]?.totalPlanned || 0),
    0
  );
  const monthlyActualTotal = MONTHS.reduce(
    (sum, month) => sum + (months[month]?.totalActual || 0),
    0
  );

  if (Math.abs(monthlyPlannedTotal - totalPlanned) > 0.000001) {
    planActualValidationErrors.push(
      `${depot}: planned total mismatch (${monthlyPlannedTotal} vs ${totalPlanned})`
    );
  }
  if (Math.abs(monthlyActualTotal - totalActual) > 0.000001) {
    planActualValidationErrors.push(
      `${depot}: actual total mismatch (${monthlyActualTotal} vs ${totalActual})`
    );
  }

  const avgDeviation =
    locationEvents[depot] && locationEvents[depot].length > 0
      ? locationEvents[depot].reduce((s, e) => s + (e.deviation > 0 ? e.deviation : 0), 0) /
        locationEvents[depot].filter((e) => e.deviation > 0).length || 0
      : 0;

  let dominantCategory = "On Track";
  const counts = { Critical: totalCritical, High: totalHigh, Medium: totalMedium, "Slightly Above": totalSlightlyAbove, "On Track": totalOnTrack };
  let maxCount = 0;
  for (const [cat, cnt] of Object.entries(counts)) {
    if (cat !== "On Track" && cnt > maxCount) {
      maxCount = cnt;
      dominantCategory = cat;
    }
  }
  if (maxCount === 0) dominantCategory = "On Track";

  locationsSummary.push({
    depot,
    months,
    aggregate: {
      totalTrips,
      totalCritical,
      totalHigh,
      totalMedium,
      totalSlightlyAbove,
      totalOnTrack,
      percentCritical: Math.round(percentCritical * 100) / 100,
      isStructural,
      structuralMonths,
      // For Wall of Shame problem type badge.
      weekdayStructural: weekdayCriticalPattern,
      totalPlanned,
      totalActual,
      totalLostMinutes: lostMinutes,
      totalLostHours: lostHours,
      avgDeviation: Math.round(avgDeviation * 100) / 100,
      dominantCategory,
      reasonContext: lastReasonContext,
      deviationContext: deviationContextByDepot.get(depot) || lastReasonContext,
      locationFile: depot.replace(/[^a-zA-Z0-9_-]/g, "_") + ".json",
    },
    rank: 0,
  });
}

// Ranking: match Wall of Shame CSV order first (worst -> best),
// then fall back to highest critical deviations + trips.
locationsSummary.sort((a, b) => {
  const aWallRank = wallRankByDepot.get(a.depot);
  const bWallRank = wallRankByDepot.get(b.depot);

  if (aWallRank !== undefined && bWallRank !== undefined) {
    return aWallRank - bWallRank;
  }
  if (aWallRank !== undefined) return -1;
  if (bWallRank !== undefined) return 1;

  if (a.aggregate.totalCritical !== b.aggregate.totalCritical)
    return b.aggregate.totalCritical - a.aggregate.totalCritical;
  if (a.aggregate.totalTrips !== b.aggregate.totalTrips)
    return b.aggregate.totalTrips - a.aggregate.totalTrips;
  if (a.aggregate.percentCritical !== b.aggregate.percentCritical)
    return b.aggregate.percentCritical - a.aggregate.percentCritical;
  return a.depot.localeCompare(b.depot);
});

locationsSummary.forEach((loc, i) => {
  loc.rank = i + 1;
});

if (planActualValidationErrors.length > 0) {
  throw new Error(
    `Plan/actual validation failed:\n${planActualValidationErrors.join("\n")}`
  );
}

fs.writeFileSync(
  path.join(OUTPUT_DIR, "locations-summary.json"),
  JSON.stringify(locationsSummary, null, 2)
);
console.log(
  `  -> locations-summary.json (${locationsSummary.length} locations, ranked)`
);

console.log("\nDone! All data files written to public/data/");
console.log(`  Top 5 worst locations:`);
for (let i = 0; i < Math.min(5, locationsSummary.length); i++) {
  const l = locationsSummary[i];
  console.log(
    `    #${l.rank} ${l.depot} - ${l.aggregate.percentCritical}% critical, ${l.aggregate.totalLostHours}h lost, structural: ${l.aggregate.isStructural}`
  );
}

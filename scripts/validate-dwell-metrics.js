/**
 * Validates public/data JSON against source spreadsheets in docs/data.
 * Mirrors field logic in scripts/process-data.js (dwell source event → demo LOD in JSON, Q4 months).
 *
 * Usage: node scripts/validate-dwell-metrics.js
 */

const fs = require("fs");
const path = require("path");
const Papa = require("papaparse");
const { rowUsesDwellSourceEvent } = require("./demo-terminology");

const DOCS_DIR = path.join(__dirname, "..", "docs", "data");
const PUBLIC_DATA = path.join(__dirname, "..", "public", "data");

const MONTHS = ["2024-10", "2024-11", "2024-12"];

function readCsv(filename) {
  const raw = fs.readFileSync(path.join(DOCS_DIR, filename), "utf-8");
  const result = Papa.parse(raw, { header: true, skipEmptyLines: true });
  return result.data;
}

function num(str) {
  if (!str || str === "") return 0;
  return parseFloat(str) || 0;
}

function pct(str) {
  if (!str) return 0;
  return parseFloat(String(str).replace("%", "")) || 0;
}

function approx(a, b, eps) {
  return Math.abs(a - b) <= (eps ?? 0.005);
}

const issues = [];
function fail(msg) {
  issues.push(msg);
}

// --- Load spreadsheets (same files as process-data.js) ---
const monthlyRaw = readCsv("CK_Dwd_0316_Routes_Q4.2024 - Monthly Summary - Sam.csv");
const wosRaw = readCsv("CK_Dwd_0316_Routes_Q4.2024 - Wall of shame - Sam.csv");

const monthlyByDepot = new Map();
for (const r of monthlyRaw) {
  const depot = (r.Depot || "").trim();
  if (!depot) continue;
  monthlyByDepot.set(depot, r);
}

const wallByDepot = new Map();
for (const r of wosRaw) {
  const depot = String(r.Depot || "").trim();
  if (!depot || depot === "...") continue;
  wallByDepot.set(depot, {
    totalTrips: num(r["Unique Trips for the Q4'2024"]),
    totalCritical: num(r["Total Critical Deviations for the Q4'2024"]),
    percentCritical: num(r["% Critical Deviations for the Q4'2024"]),
  });
}

// --- Recompute from Deviation Summary (source dwell event only; JSON uses demo code LOD) ---
const devRaw = fs.readFileSync(
  path.join(DOCS_DIR, "CK_Dwd_0316_Routes_Q4.2024 - Deviation Summary.csv"),
  "utf-8"
);
const devRows = Papa.parse(devRaw, { header: true, skipEmptyLines: true }).data;

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const lostByDepot = {};
const lostByDepotMonth = {};
const plannedActualByDepotMonth = {};
const lodTripIds = new Set();
const allTripIds = new Set();

for (const row of devRows) {
  const tripId = (row.Trip || "").trim();
  if (tripId) allTripIds.add(tripId);

  if (!rowUsesDwellSourceEvent(row)) continue;
  if (tripId) lodTripIds.add(tripId);

  const depot = (row.Depot || "").trim();
  if (!depot) continue;

  const deviation = num(row.Deviation);
  const actStandard = num(row["Act. Standard"]);
  const actReal = num(row["Act. Real"]);
  const arrivalTime = row["Arrival time"] || "";
  let eventMonth = "";
  if (arrivalTime) {
    const date = new Date(arrivalTime);
    if (!isNaN(date.getTime())) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      eventMonth = `${y}-${m}`;
    }
  }

  if (deviation > 0) {
    lostByDepot[depot] = (lostByDepot[depot] || 0) + deviation;
    if (MONTHS.includes(eventMonth)) {
      if (!lostByDepotMonth[depot]) lostByDepotMonth[depot] = {};
      lostByDepotMonth[depot][eventMonth] =
        (lostByDepotMonth[depot][eventMonth] || 0) + deviation;

      if (!plannedActualByDepotMonth[depot]) plannedActualByDepotMonth[depot] = {};
      if (!plannedActualByDepotMonth[depot][eventMonth]) {
        plannedActualByDepotMonth[depot][eventMonth] = { planned: 0, actual: 0 };
      }
      plannedActualByDepotMonth[depot][eventMonth].planned += actStandard;
      plannedActualByDepotMonth[depot][eventMonth].actual += actReal;
    }
  }
}

// --- Load built JSON ---
const locationsSummary = JSON.parse(
  fs.readFileSync(path.join(PUBLIC_DATA, "locations-summary.json"), "utf-8")
);
const tripMetrics = JSON.parse(fs.readFileSync(path.join(PUBLIC_DATA, "trip-metrics.json"), "utf-8"));

// --- 1) Trip metrics (global) ---
if (tripMetrics.lulTripsQuarter !== lodTripIds.size) {
  fail(
    `trip-metrics.json lulTripsQuarter (${tripMetrics.lulTripsQuarter}) !== distinct dwell-source Trip IDs in Deviation CSV (${lodTripIds.size})`
  );
}
if (tripMetrics.uniqueTripsQuarter !== allTripIds.size) {
  fail(
    `trip-metrics.json uniqueTripsQuarter (${tripMetrics.uniqueTripsQuarter}) !== distinct Trip IDs (all events) in Deviation CSV (${allTripIds.size})`
  );
}

// --- 2) Per location: wall totals, monthly rows, lost minutes, plan/actual ---
let wallChecked = 0;
let monthlyChecked = 0;
let lostChecked = 0;
let planActualChecked = 0;

for (const loc of locationsSummary) {
  const depot = loc.depot;
  const agg = loc.aggregate;
  const wall = wallByDepot.get(depot);

  if (wall) {
    wallChecked++;
    if (!approx(agg.totalTrips, wall.totalTrips, 0.01) || agg.totalTrips !== wall.totalTrips) {
      if (Math.round(agg.totalTrips) !== Math.round(wall.totalTrips)) {
        fail(`${depot} wall totalTrips: JSON ${agg.totalTrips} vs Wall CSV ${wall.totalTrips}`);
      }
    }
    if (Math.round(agg.totalCritical) !== Math.round(wall.totalCritical)) {
      fail(`${depot} wall totalCritical: JSON ${agg.totalCritical} vs Wall CSV ${wall.totalCritical}`);
    }
    if (!approx(agg.percentCritical, wall.percentCritical, 0.02)) {
      fail(
        `${depot} wall percentCritical: JSON ${agg.percentCritical} vs Wall CSV ${wall.percentCritical}`
      );
    }
  }

  const mRow = monthlyByDepot.get(depot);
  if (mRow) {
    for (const m of MONTHS) {
      const md = loc.months[m];
      if (!md) continue;
      const tripCount = num(mRow[`${m} - Trip Count`]);
      const criticalCount = num(mRow[`${m} - Critical Count`]);
      const pctCritical = pct(mRow[`${m} - % Critical`]);

      monthlyChecked++;
      if (md.tripCount !== tripCount) {
        fail(`${depot} ${m} tripCount: JSON ${md.tripCount} vs Monthly CSV ${tripCount}`);
      }
      if (md.criticalCount !== criticalCount) {
        fail(`${depot} ${m} criticalCount: JSON ${md.criticalCount} vs Monthly CSV ${criticalCount}`);
      }
      if (!approx(md.percentCritical, pctCritical, 0.02)) {
        fail(
          `${depot} ${m} percentCritical: JSON ${md.percentCritical} vs Monthly CSV ${pctCritical}`
        );
      }
    }
  }

  const expectedLost = lostByDepot[depot] || 0;
  lostChecked++;
  if (!approx(agg.totalLostMinutes, expectedLost, 0.5)) {
    fail(
      `${depot} totalLostMinutes: JSON ${agg.totalLostMinutes} vs sum(Deviation>0) dwell source event from Deviation CSV ${expectedLost.toFixed(2)}`
    );
  }

  for (const m of MONTHS) {
    const md = loc.months[m];
    if (!md) continue;
    const expectedM = lostByDepotMonth[depot]?.[m] || 0;
    if (!approx(md.lostMinutes, expectedM, 0.5)) {
      fail(
        `${depot} ${m} lostMinutes: JSON ${md.lostMinutes} vs Deviation CSV rollup ${expectedM.toFixed(2)}`
      );
    }
    const pa = plannedActualByDepotMonth[depot]?.[m] || { planned: 0, actual: 0 };
    if (!approx(md.totalPlanned, pa.planned, 0.5)) {
      fail(
        `${depot} ${m} totalPlanned: JSON ${md.totalPlanned} vs Deviation CSV (deviation>0 dwell source) ${pa.planned.toFixed(2)}`
      );
    }
    if (!approx(md.totalActual, pa.actual, 0.5)) {
      fail(
        `${depot} ${m} totalActual: JSON ${md.totalActual} vs Deviation CSV (deviation>0 dwell source) ${pa.actual.toFixed(2)}`
      );
    }
    planActualChecked++;
  }
}

// --- 3) Network rollups: sum monthly trips should match sum of per-month trip counts in JSON (before wall override on aggregate only) ---
let sumMonthlyTrips = 0;
let sumMonthlyCritical = 0;
for (const loc of locationsSummary) {
  for (const m of MONTHS) {
    sumMonthlyTrips += loc.months[m]?.tripCount ?? 0;
    sumMonthlyCritical += loc.months[m]?.criticalCount ?? 0;
  }
}

console.log("=== Dwell metrics validation (docs/data CSV vs public/data JSON) ===\n");
console.log(`Locations in locations-summary.json: ${locationsSummary.length}`);
console.log(`Wall CSV depots matched: ${wallChecked}`);
console.log(`Monthly field checks (depot × month): ${monthlyChecked}`);
console.log(`Lost-minutes checks (per depot): ${lostChecked}`);
console.log(`Plan/actual checks (depot × month): ${planActualChecked}`);
console.log(
  `\nNetwork sum of Monthly CSV trip counts (all locations, Q4): ${sumMonthlyTrips} trips, ${sumMonthlyCritical} critical rows`
);
console.log("(Note: aggregate.totalTrips per store uses Wall 'Unique Trips Q4' when present; monthly tripCount stays Monthly Summary.)");

if (issues.length === 0) {
  console.log("\n✅ All checks passed.\n");
  process.exit(0);
}

console.log(`\n❌ ${issues.length} issue(s):\n`);
for (const line of issues.slice(0, 80)) {
  console.log(`  - ${line}`);
}
if (issues.length > 80) {
  console.log(`  ... and ${issues.length - 80} more`);
}
console.log("");
process.exit(1);

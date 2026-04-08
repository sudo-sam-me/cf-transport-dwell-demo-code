# Dwell metrics validation

This project’s analytics are sourced from the CSV exports in **`docs/data/`** and compiled into **`public/data/`** by **`scripts/process-data.js`**.

## Run validation

From the repo root:

```bash
npm run validate-data
```

This runs **`scripts/validate-dwell-metrics.js`**, which compares **`public/data/locations-summary.json`** and **`public/data/trip-metrics.json`** against:

| Source file | What is checked |
|-------------|-----------------|
| **CK_Dwd_0316_Routes_Q4.2024 - Wall of shame - Sam.csv** | For depots present in the Wall file: `aggregate.totalTrips`, `totalCritical`, `percentCritical` match the Wall columns (*Unique Trips for the Q4'2024*, *Total Critical Deviations…*, *% Critical…*). |
| **CK_Dwd_0316_Routes_Q4.2024 - Monthly Summary - Sam.csv** | For every location × month (`2024-10`, `2024-11`, `2024-12`): `tripCount`, `criticalCount`, `percentCritical` match the Monthly Summary columns. |
| **CK_Dwd_0316_Routes_Q4.2024 - Deviation Summary.csv** | **Source event LUL only** (same rule as `process-data.js`). Location JSON keeps **LUL**; the app maps to demo **LOD** in `getLocationEvents` for display.<br>• Sum of **positive** `Deviation` per depot → `aggregate.totalLostMinutes`<br>• Same sum per depot × month → `months[m].lostMinutes`<br>• Sum of `Act. Standard` / `Act. Real` on rows with **Deviation > 0** in Q4 months → `totalPlanned` / `totalActual` per month<br>• Distinct `Trip` IDs on those rows → `trip-metrics.json` `lulTripsQuarter`<br>• Distinct `Trip` IDs (all events) → `uniqueTripsQuarter` |

## Definitions (aligned with the app)

- **Dwell / lost time**: Only rows with **Event = LUL** in the Deviation Summary CSV. Lost minutes are the sum of **Deviation** where **Deviation > 0** (excess actual vs planned dwell). Location JSON keeps **`event`: LUL**; the UI shows **LOD** via `demoEventDisplay` in `getLocationEvents`.
- **Transport type demo code**: JSON keeps **`type`: TRC** where applicable; the UI shows **VAN** via `demoTypeDisplay` in `getLocationEvents`. `decodeType` resolves **VAN** back to **TRC** for reference lookups.
- **Flow code demo mapping** (delivery `code` on event rows): **FRS→FSH**, **SEC→DGD**, **PSC→FPR** via `demoFlowCodeDisplay` in `getLocationEvents`; `decodeCode` maps demo codes back for reference lookups.
- **Type demo mapping**: **TRC→VAN**, **STRTRU→CAR** via `demoTypeDisplay`; `decodeType` reverses for reference lookups.
- **Brand demo mapping** (`brand` on event rows): **DEP→WHS**, **CMI→MKT**, **PLA→CHY**, **CMF→FRA**, **EXP→XPS**, **ROB→RPS** via `demoBrandDisplay`; `decodeBrand` reverses for reference lookups.
- **Editor / partner mapping** (`editor` on event rows): **JOST→TRVO**; **DISTRI-LOG** and **DISTRILOG→FLYP** (data uses hyphen; reference table uses `DISTRILOG`) via `demoEditorDisplay`; `decodeEditor` uses `editorCodeForReferenceLookup`.
- **Depot / store id (display only)**: suffix **GB→AA**, **CA→BB** via `demoDepotDisplay` in the Wall of Shame, snapshot, and rail copy. JSON `depot`, `locationFile`, and event `depot` stay on source codes for loads and joins.
- **Planned / actual hours** in the UI: Built from **Act. Standard** and **Act. Real** on those same **positive-deviation** dwell-source rows, rolled up by arrival month in Q4.
- **Quarter trip totals on the Wall of Shame row**: After build, **`aggregate.totalTrips` / `totalCritical`** for depots listed in the Wall CSV are taken from that CSV so the table matches the spreadsheet; **per-month** counts still come from **Monthly Summary**.

## Refreshing data after CSV changes

```bash
npm run process-data
npm run validate-data
```

`process-data` must complete without throwing (it already validates that monthly planned/actual sums match the dwell-source deviation rollup per depot).

## Last validation

Run `npm run validate-data` locally; exit code **0** means all automated checks passed.

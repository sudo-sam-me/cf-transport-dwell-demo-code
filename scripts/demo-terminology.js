/**
 * Demo terminology for **scripts only**. Source CSVs keep production codes; `public/data`
 * JSON keeps those same codes. The Next app maps row fields in `getLocationEvents` and depot suffixes via `demoDepotDisplay` in UI.
 * Keep this file in sync with `src/lib/demo-terminology.ts`.
 */

const SOURCE_DWELL_EVENT = "LUL";
const DEMO_DWELL_EVENT = "LOD";

const SOURCE_TO_DEMO_TYPE_CODE = { TRC: "VAN", STRTRU: "CAR" };

const SOURCE_TO_DEMO_BRAND_CODE = {
  DEP: "WHS",
  CMI: "MKT",
  PLA: "CHY",
  CMF: "FRA",
  EXP: "XPS",
  ROB: "RPS",
};

function rowUsesDwellSourceEvent(row) {
  return String(row.Event || "").trim() === SOURCE_DWELL_EVENT;
}

function demoTypeDisplay(value) {
  const c = String(value || "").trim();
  return SOURCE_TO_DEMO_TYPE_CODE[c] || c;
}

function demoBrandDisplay(value) {
  const c = String(value || "").trim();
  if (!c) return c;
  return SOURCE_TO_DEMO_BRAND_CODE[c] || c;
}

const SOURCE_TO_DEMO_EDITOR_CODE = {
  JOST: "TRVO",
  "DISTRI-LOG": "FLYP",
  DISTRILOG: "FLYP",
};

function demoEditorDisplay(value) {
  const c = String(value || "").trim();
  if (!c) return c;
  return SOURCE_TO_DEMO_EDITOR_CODE[c] || c;
}

const SOURCE_TO_DEMO_FLOW_CODE = { FRS: "FSH", SEC: "DGD", PSC: "FPR" };

function demoFlowCodeDisplay(value) {
  const c = String(value || "").trim();
  return SOURCE_TO_DEMO_FLOW_CODE[c] || c;
}

function demoDepotDisplay(value) {
  const s = String(value || "").trim();
  if (!s) return s;
  if (s.endsWith("GB")) return s.slice(0, -2) + "AA";
  if (s.endsWith("CA")) return s.slice(0, -2) + "BB";
  return s;
}

module.exports = {
  SOURCE_DWELL_EVENT,
  DEMO_DWELL_EVENT,
  SOURCE_TYPE_TRUCK: "TRC",
  DEMO_TYPE_VAN: "VAN",
  SOURCE_TO_DEMO_TYPE_CODE,
  SOURCE_TO_DEMO_BRAND_CODE,
  SOURCE_TO_DEMO_EDITOR_CODE,
  SOURCE_TO_DEMO_FLOW_CODE,
  rowUsesDwellSourceEvent,
  demoTypeDisplay,
  demoBrandDisplay,
  demoEditorDisplay,
  demoFlowCodeDisplay,
  demoDepotDisplay,
};

/**
 * Restore source event code `LUL` in location JSON (undo demo LOD in files).
 * Demo UI still shows LOD via `demoEventDisplay` in `getLocationEvents`.
 */
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "public", "data", "locations");
let touched = 0;
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".json")) continue;
  const fp = path.join(dir, f);
  const s = fs.readFileSync(fp, "utf8");
  const n = s.replaceAll('"event":"LOD"', '"event":"LUL"');
  if (n !== s) {
    fs.writeFileSync(fp, n);
    touched++;
  }
}
console.log(`patch-restore-source-lul-events: updated ${touched} file(s).`);

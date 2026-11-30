import active from "../docs/coverage/active-profiles.json";
import published from "../docs/coverage/report-schema-4.0.0.json";
export default active;
export const demoSnapshots = active.filter(p => p.mode === "DEMO");
export const historicalDemoSnapshots = published.filter(p => p.mode === "DEMO");
export const baiSnapshots = published.filter(p => p.profileId === "huntington-bai2-public-2026-r1");
export const wireSnapshots = published.filter(p => p.profileId === "huntington-csv-wire-public-2026-r1");
export const r2Snapshot = active.find(p => p.profileId === "nacha-origination-expanded-public-2026-r2");

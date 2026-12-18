// The small pictures on the My Records page. The normal patient app keeps the emoji; the white label page supplies line
// icons through this context (pages/whiteLabel/WlRecords.jsx), so the shared page itself looks the same as before.
import { createContext } from "react";

export const DEFAULT_RECORD_ICONS = { rx: "💊", cert: "📄", report: "🩺", download: "⬇ ", warn: "⚠️ " };
export const RecordIcons = createContext(DEFAULT_RECORD_ICONS);

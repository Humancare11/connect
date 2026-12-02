// Runs once after the whole run. Tests that restart the backend (helpers/resilience.js) start the new one detached, so it
// outlives its worker and would keep port 5000 busy for the next run. startBackend() records its pid; stop exactly that process.
import { stopRespawnedBackend } from "./helpers/resilience.js";

export default async function globalTeardown() {
  stopRespawnedBackend();
}

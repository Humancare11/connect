// Which lines of the opening checklist are done. The server does the hand-off and the coverage check in one request, so:
// all three when the session is ready; otherwise the first once the answer has taken longer than SECOND_LINE_AFTER_MS
// (the second line is then the one running); otherwise none (the first line is running).
export const SECOND_LINE_AFTER_MS = 1100;

export function bootProgress({ ready, waitedMs }) {
  if (ready) return 3;
  return waitedMs >= SECOND_LINE_AFTER_MS ? 1 : 0;
}

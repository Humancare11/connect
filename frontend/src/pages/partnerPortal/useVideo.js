// What the team can do with the video room of a case. The rooms themselves are made by the existing Direct Video API.
import { useQuery } from '@tanstack/react-query';
import { usePortal } from './context.js';

// A room that was made while saving it on the case failed. The next press uses it, so no second room is left behind.
const made = new Map();
export function useMake(c) {
  const { api, run, say, reason } = usePortal();
  return async () => {
    const instead = c.video.room?.id || (c.link ? 'pasted' : ''), key = `${c.id} ${c.offer?.id} ${instead}`;
    if (!made.has(key)) {
      try { made.set(key, await api.makeRoom({ doctorId: c.offer?.doctorId, note: c.no })); } catch (e) { say(reason(e, 'The video link was not made. Try again.'), true); return false; }
    }
    const ok = await run(c.id, 'room', { roomId: made.get(key), instead }, 'Video link made. The partner can send it', (e) => { if (e?.response?.status < 500) made.delete(key); });
    if (ok) made.delete(key);
    return ok;
  };
}
// Closes or extends a room with the existing Direct Video API, then writes it in the history of the case.
export function useRoomCall(c) {
  const { run, say, reason } = usePortal();
  return async (call, roomId, action, done) => {
    try { await call(roomId); } catch (e) { say(reason(e, 'That did not work. Try again.'), true); return; }
    await run(c.id, action, { roomId }, done);
  };
}

// Who is in the rooms of these cases now. Refreshed with everything else on the page. Without an answer it is left out.
export function useLive(cases) {
  const { api, side } = usePortal(), ids = cases.filter((c) => c.video?.room?.state === 'open').map((c) => c.id);
  const { data, isError } = useQuery({ queryKey: ['partner-portal', side, 'live', ids], queryFn: () => api.live(ids), enabled: ids.length > 0, staleTime: 0, refetchOnWindowFocus: true, retry: false });
  return (!isError && ids.length > 0 && data) || {};
}

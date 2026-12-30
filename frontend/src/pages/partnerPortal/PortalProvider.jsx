import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { portalApi } from '../../api/partnerPortalApi';
import { onAlert } from './alerts.js';
import { CONFIG } from './config.js';
import { PortalContext } from './context.js';

// The server's own words when it said no, otherwise a plain sentence.
const reason = (e, other) => { const r = e?.response; return r && r.status < 500 && r.data?.msg ? r.data.msg : other; };
const saveBlob = ({ name, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

/* side  'partner' or 'team'
   me    the person who is logged in: { id, name, company, zone } */
export default function PortalProvider({ side, me, children }) {
  const api = portalApi[side], client = useQueryClient();
  const [toast, setToast] = useState(null), timer = useRef(0);
  const say = useCallback((text, bad) => { clearTimeout(timer.current); setToast({ text, bad, id: Date.now() }); timer.current = setTimeout(() => setToast(null), bad ? 7000 : 3200); }, []);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(t); }, []); // keeps "in 12 min" right

  // News comes in by itself while somebody is using the page. Not when they left: a request counts as activity, and an
  // open page must not keep a person logged in.
  const lastUse = useRef(0), used = useCallback((ms) => Date.now() - lastUse.current < ms, []);
  useEffect(() => {
    const again = () => client.invalidateQueries({ queryKey: ['partner-portal', side] });
    let late = false; // something was new while nobody used the page
    const mark = () => { lastUse.current = Date.now(); if (late) { late = false; again(); } };
    mark();
    const names = ['pointerdown', 'pointermove', 'keydown', 'scroll'];
    names.forEach((n) => window.addEventListener(n, mark, { passive: true }));
    const t = setInterval(() => { if (document.visibilityState === 'visible' && used(12e4)) again(); }, 6e4);
    const off = onAlert(() => { if (used(12e4)) again(); else late = true; });
    return () => { clearInterval(t); off(); names.forEach((n) => window.removeEventListener(n, mark)); };
  }, [client, side, used]);

  // Does one action on a case. True when it was saved. `failed` gets the error, if somebody needs it.
  const run = useCallback(async (id, action, data, done, failed) => {
    try {
      const c = await api.act(id, action, data || {});
      // An older answer that is still on its way must not take the place of this one
      await client.cancelQueries({ queryKey: ['partner-portal', side, 'case', id] });
      client.setQueryData(['partner-portal', side, 'case', id], c);
      client.invalidateQueries({ queryKey: ['partner-portal', side, 'list'] });
      client.invalidateQueries({ queryKey: ['partner-portal', side, 'bills'] });
      client.invalidateQueries({ queryKey: ['partner-portal', side, 'links'] });
      if (done) say(done);
      return true;
    } catch (e) {
      failed?.(e);
      say(reason(e, 'That did not save. Check your internet and try again.'), true);
      if (e?.response?.status === 409) client.invalidateQueries({ queryKey: ['partner-portal', side] }); // show the case as it is now
      return false;
    }
  }, [api, client, side, say]);

  const value = useMemo(() => {
    const base = CONFIG.base[side], team = side === 'team';
    const to = { home: base, add: base + (team ? '/new' : '/submit-case'), bills: base + (team ? '/bills' : '/billing'), links: base + '/links', one: (c) => `${base}${team ? '' : '/cases'}/${c.id}` };
    // The new tab opens at once, because a browser blocks one that opens later.
    const openUrl = async (get, wrong) => {
      const tab = window.open('', '_blank');
      if (tab) tab.opener = null;
      try {
        const { url } = await get();
        if (tab) tab.location.replace(url); else window.location.assign(url);
      } catch (e) { tab?.close(); say(reason(e, wrong), true); }
    };
    return {
      side, me, api, run, say, toast, now, used, to, openUrl,
      reason,
      // Saves files on the server. Null when it did not work.
      upload: async (files) => {
        try { const out = []; for (const f of files) out.push(await api.upload(f)); return out; } catch (e) { say(reason(e, 'The file was not saved. Check your internet and try again.'), true); return null; }
      },
      openFile: (c, doc) => openUrl(() => api.file(c.id, doc.id), 'The document did not open. Try again.'),
      download: (file) => { try { saveBlob(file); } catch { say('The file did not download. Try again.', true); } },
    };
  }, [side, me, api, run, say, toast, now, used]);
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

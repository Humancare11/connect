// Every video visit in one place, for our team only: make a link, send it, see who is in the room, and close old links.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CONFIG, fullName } from './config.js';
import { usePortal } from './context.js';
import { Page, Pill } from './parts.jsx';
import { clock, dayText, timeIn } from './places.js';
import { useLive } from './useVideo.js';
import { Links, OldLinks } from './Video.jsx';

const STATE = { open: ['Link open', 'green'], expired: ['Link ended', 'amber'], closed: ['Link closed', 'grey'], pasted: ['Pasted link', 'blue'], none: ['No link yet', 'grey'] };
export default function VideoLinks() {
  const { side, to, api } = usePortal(), [n, setN] = useState(20);
  const { data, isError, refetch } = useQuery({ queryKey: ['partner-portal', side, 'links', n], queryFn: () => api.links({ limit: n }), staleTime: 0, refetchOnWindowFocus: true, placeholderData: keepPreviousData });
  const list = data?.items || [], live = useLive(list);
  const when = (c) => (c.offer ? `${dayText(c.offer.at, CONFIG.homeZone).replace(/^./, (x) => x.toUpperCase())}, ${clock(timeIn(c.offer.at, CONFIG.homeZone))} ${CONFIG.homeZoneName}` : 'No time saved');
  return (
    <Page>
      <div className="hp-top"><h1>Video links</h1><p>Make a link, send it, and see who is in the room.</p></div>
      {list.map((c) => { const going = ['ready', 'live'].includes(c.stage), [word, color] = STATE[c.video.room?.state || (c.link ? 'pasted' : 'none')]; return (
        <section className={'hp-card hp-linkrow' + (c.spareAsked && going ? ' is-bad' : '')} key={c.id}>
          <div className="hp-between"><div><h2><Link to={to.one(c)}>{fullName(c)}</Link> <Pill c={c} /></h2><p className="hp-note">{[c.no, when(c), c.doctor, c.partner].filter(Boolean).join('. ')}</p></div><span className={'hp-pill is-' + color}>{word}</span></div>
          <OldLinks c={c} />
          {going && <Links c={c} live={live[c.id]} ask />}
        </section>); })}
      {!list.length && <section className="hp-card"><p role="status">{isError ? <>The video links did not load. <button type="button" className="hp-link" onClick={() => refetch()}>Try again</button></> : data ? 'There is no video visit now. When you confirm one, it shows here.' : 'Opening the video links'}</p></section>}
      {data?.total > list.length && <div><button type="button" className="hp-button is-plain" onClick={() => setN(n + 20)}>Show more</button></div>}
    </Page>
  );
}

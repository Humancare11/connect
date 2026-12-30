import { useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AlertNotes from './AlertNotes.jsx';
import { CONFIG } from './config.js';
import { usePortal } from './context.js';
import { useSwitches } from './switchContext.js';
import { setVoice, voiceOn, watchVoice } from './voiceChoice.js';
import './fonts.css';
import './portal.css';

// Partner only. "Off" stops the voice, the messages on the screen stay.
function VoiceButton() {
  const on = useSyncExternalStore(watchVoice, voiceOn);
  return (
    <button type="button" className="hp-voice" onClick={() => setVoice(!on)} title={on ? 'New alerts are spoken. Press to switch the voice off.' : 'New alerts are not spoken. Press to switch the voice on.'}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d={on ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6a9 9 0 0 1 0 12' : 'm16 9.5 5 5m0-5-5 5'} /></svg>
      {on ? 'Voice on' : 'Voice off'}
    </button>
  );
}

// The header and menu around every page. The team's pages are inside the admin dashboard, so they get only the tabs.
export default function Frame({ children, onLogout }) {
  const { side, me, to, toast } = usePortal(), { video, alerts } = useSwitches();
  const path = useLocation().pathname.replace(/(.)\/$/, '$1');
  const team = side === 'team', links = team && video, other = [to.add, to.bills, ...(links ? [to.links] : [])].includes(path);
  const tab = (p, name, on = path === p) => <Link to={p} aria-current={on ? 'page' : undefined}>{name}</Link>;
  const tabs = <nav aria-label={team ? 'Partner cases' : 'Main'}>{tab(to.home, 'Cases', !other)}{tab(to.add, team ? 'Add a case' : 'Raise a case')}{links && tab(to.links, 'Video links')}{tab(to.bills, 'Bills')}</nav>;
  return (
    <div className={'hp hp-' + side}>
      {team ? <div className="hp-header is-inside"><div className="hp-wrap">{tabs}</div></div>
        : <header className="hp-header"><div className="hp-wrap">
          <Link to={to.home} className="hp-logo" aria-label={`${CONFIG.siteName}, all cases`}><img src={CONFIG.logo} alt="" width="124" height="56" /></Link>
          {tabs}
          <div className="hp-who"><p className="hp-me">Welcome, <b>{me.company}</b></p><div className="hp-tools">{alerts && <VoiceButton />}<button type="button" className="hp-out" onClick={onLogout}>Log out</button></div></div>
        </div></header>}
      {!team && <AlertNotes low />}
      {children}
      <div className="hp-toast" role="status">{toast && <p key={toast.id} className={toast.bad ? 'is-bad' : ''}>{toast.text}</p>}</div>
    </div>
  );
}

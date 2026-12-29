import { Link, useLocation } from 'react-router-dom';
import { CONFIG } from './config.js';
import { usePortal } from './context.js';
import { useSwitches } from './switchContext.js';
import './fonts.css';
import './portal.css';

// The header and menu around every page. The team's pages are inside the admin dashboard, so they get only the tabs.
export default function Frame({ children, onLogout }) {
  const { side, me, to, toast } = usePortal(), { video } = useSwitches();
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
          <p className="hp-me">{me.company}{me.name !== me.company && <small>{me.name}</small>}</p>
          <button type="button" className="hp-out" onClick={onLogout}>Log out</button>
        </div></header>}
      {children}
      <div className="hp-toast" role="status">{toast && <p key={toast.id} className={toast.bad ? 'is-bad' : ''}>{toast.text}</p>}</div>
    </div>
  );
}

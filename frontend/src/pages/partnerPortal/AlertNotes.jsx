import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { closeAlert, shownAlerts, watchShown } from './alerts.js';
import './alertNotes.css';

// The small messages with a case number, for example "HC-2026-000005: the video link is ready". `newTab` is for a page
// that must stay open. `low` puts them at the bottom left on a computer, where the partner dashboard has no buttons.
export default function AlertNotes({ newTab = false, low = false }) {
  const list = useSyncExternalStore(watchShown, shownAlerts);
  return (
    <div className={'pc-alerts' + (low ? ' is-low' : '')} role="status">
      {list.map((a) => <p key={a.id}><Link to={a.to} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})} onClick={() => closeAlert(a.id)}>{a.text}</Link><button type="button" aria-label="Close this message" onClick={() => closeAlert(a.id)}><span aria-hidden="true">×</span></button></p>)}
    </div>
  );
}

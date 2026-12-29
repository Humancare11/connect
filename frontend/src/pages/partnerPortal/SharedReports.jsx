// The page that the link in a doctor's email opens: the reports that our team shared for one partner case. It is not part
// of the doctor dashboard. It uses the doctor's normal login, and the server checks the doctor and the case every time.
import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import api from '../../api';
import { CONFIG } from './config.js';
import './fonts.css';
import './portal.css';

// A login that ended is renewed once here. The app's own way would also sign out an admin in the same browser.
const cfg = { authRole: 'doctor', skipAuthRefresh: true, skipUrlNormalize: true };
async function get(path, more) {
  const ask = () => api.get(`/api/partner/doctor/cases/${path}`, { ...cfg, ...more }).then((r) => r.data);
  try { return await ask(); } catch (e) {
    if (e?.response?.status !== 401) throw e;
    try { await api.post('/api/auth/refresh', null, cfg); } catch { throw e; }
    return ask();
  }
}

export default function SharedReports() {
  const { id } = useParams(), here = useLocation().pathname;
  const [c, setC] = useState(null), [state, setState] = useState('open'), [busy, setBusy] = useState(''), [bad, setBad] = useState('');
  const failed = useCallback((e) => setState(e?.response?.status === 401 ? 'login' : e?.response?.status === 404 ? 'no' : 'error'), []);
  const load = useCallback(() => get(encodeURIComponent(id)).then((x) => { setC(x); setState('ok'); }, failed), [id, failed]);
  useEffect(() => { document.title = `Shared reports, ${CONFIG.siteName}`; load(); }, [load]);
  const download = async (f) => {
    if (busy) return;
    setBusy(f.id); setBad('');
    try {
      const data = await get(`${encodeURIComponent(id)}/files/${encodeURIComponent(f.id)}`, { responseType: 'blob' });
      const ext = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'text/plain': '.txt', 'application/msword': '.doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx' }[data.type.split(';')[0]] || '';
      const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = `${c.no} ${f.name}${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) {
      if ([401, 404].includes(e?.response?.status)) failed(e); else setBad('The report did not open. Try again.');
    } finally { setBusy(''); }
  };
  if (state === 'login') return <Navigate to="/doctor-login" replace state={{ from: here }} />;
  return (
    <div className="hp"><main id="main-content" tabIndex={-1} className="hp-wrap hp-main is-narrow">
      <img src={CONFIG.logo} alt={CONFIG.siteName} width="124" height="56" />
      {state === 'open' && <p className="hp-note" role="status">Opening the reports</p>}
      {state === 'no' && <div className="hp-top"><h1>You cannot open these reports</h1><p>The visit may have another doctor now, or it is cancelled. Please ask our team if you think this is wrong.</p></div>}
      {state === 'error' && <><div className="hp-top"><h1>The reports did not open</h1><p>Check your internet and try again.</p></div><div className="hp-line"><button type="button" className="hp-button" onClick={load}>Try again</button></div></>}
      {state === 'ok' && <><div className="hp-top"><h1>Shared reports</h1><p>{c.service}. Case <span className="hp-no">{c.no}</span>.</p></div>
        <section className="hp-card">{c.files.length ? <ul className="hp-docs">{c.files.map((f) => <li key={f.id}><button type="button" className="hp-link" aria-disabled={busy === f.id} onClick={() => download(f)}>{f.name}</button></li>)}</ul> : <p className="hp-note">Our team has not shared a report for this case yet.</p>}{bad && <p className="hp-warn" role="alert">{bad}</p>}</section>
        <p className="hp-note">Please keep these reports private. Do not send this link to anybody.</p></>}
    </main></div>
  );
}

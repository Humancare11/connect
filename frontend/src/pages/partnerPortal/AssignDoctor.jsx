// "Find a doctor" and "Change the doctor": the same kind of page as for appointments, with its list, ranking and styles.
// It saves nothing. The chosen doctor goes back to the form of the case, together with what was already typed there.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import '../admin/AdminAssignDoctor.css';
import { doctorDisplayName, rankDoctors } from '../admin/appointments/assignPageLogic';
import { useCase } from './CasePage.jsx';
import { CONFIG, fullName, kind, service, urgency } from './config.js';
import { usePortal } from './context.js';
import { LongText } from './parts.jsx';
import { chosen, keepDraft, readDraft } from './offerDraft.js';
import { countryName, exactText, placeText } from './places.js';

const country = (x) => (/^[A-Z]{2}$/.test(x || '') ? countryName(x) || x : x || '');

export default function AssignDoctor({ id }) {
  const { api, to } = usePortal(), navigate = useNavigate();
  const { data: c, isError } = useCase(id);
  const { data: all = [], isPending, isError: noList, refetch } = useQuery({ queryKey: ['partner-portal', 'team', 'doctors'], queryFn: api.doctors, staleTime: 6e4 });
  const [q, setQ] = useState('');
  const back = to.one({ id });
  if (isError) return <div className="aad-page"><div className="aad-empty"><p>The case did not open.</p><Link to={to.home}>Back to all cases</Link></div></div>;
  if (!c || isPending) return <div className="aad-page"><div className="aad-loading"><div className="aad-spinner" /><p>Opening the doctors</p></div></div>;

  const draft = readDraft(id), o = c.offer || c.lastOffer;
  const current = draft?.f ? (draft.f.typed ? '' : draft.f.doctorId) : o?.doctorId || '', name = draft?.f ? (draft.f.typed ? draft.f.other : draft.f.doctor) : o?.doctor;
  const closed = !['sent', 'offer', 'approved', 'ready'].includes(c.stage);
  const doctors = all.filter((d) => d.mongoId).map((d) => ({ ...d, country: country(d.country) }));
  const list = rankDoctors(doctors, { condition: c.problem, country: countryName(c.place.code) || c.place.country }, q);
  const when = c.offer?.at || c.want;
  const facts = [['Case', c.no], ['Partner', c.partner], ['Patient', fullName(c)], ['Service', service(c.service).name], ['Urgency', urgency(c.urgency).name], ['What is wrong', c.problem && <LongText text={c.problem} />], [kind(c) === 'video' ? 'Patient is in' : 'Place', placeText(c.place)], ['Language', c.patient.language], ['Visit', when ? exactText(when, c.place.zone || CONFIG.homeZone).replace(/^on /, '') : c.wantText || 'As soon as possible'], ['Current doctor', name || 'None']];
  const assign = (d) => { keepDraft(id, { f: { ...draft?.f, ...chosen(d, current) } }); navigate(back); };
  return (
    <div className="aad-page">
      <div className="aad-nav"><Link className="aad-back" to={back}>← Back to the case</Link><span className="aad-nav-dot">·</span><h1 className="aad-nav-title" style={{ margin: 0 }}>{name ? 'Change the doctor' : 'Find a doctor'}</h1></div>
      <div className="aad-appt-bar" style={{ flexWrap: 'wrap' }}>{facts.map(([k, v]) => <div className="aad-appt-field" style={{ minWidth: 130, ...(k === 'What is wrong' && c.problem.length > 60 ? { flex: '3 1 320px' } : {}) }} key={k}><span className="aad-appt-label">{k}</span><span className={'aad-appt-val' + (k === 'Current doctor' ? ' aad-appt-doctor' : '')}>{v || '-'}</span></div>)}</div>
      {closed && <div className="aad-banner aad-banner--error" role="alert">The doctor of this case can no longer be changed.</div>}
      {noList && <div className="aad-banner aad-banner--error" role="alert">The doctors did not load. <button type="button" className="aad-back" onClick={() => refetch()}>Try again</button></div>}
      <div className="aad-list-section">
        <div className="aad-list-header">
          <div className="aad-list-title"><h2>Our approved doctors</h2><p>Doctors in the patient’s country are on top. Nothing is sent when you press Assign. You add the time and the price next.</p></div>
          <label className="aad-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg><input aria-label="Search doctors by name, email, phone, ID, specialty or country" placeholder="Search name, email, phone, ID" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        </div>
        <div className="aad-doctor-list">
          <div className="aad-doctor-row aad-doctor-row--head"><div className="aad-col aad-cell-sr">No.</div><div className="aad-col aad-cell-id">Doctor ID</div><div className="aad-col aad-cell-name">Doctor name</div><div className="aad-col aad-cell-specialty">Specialty</div><div className="aad-col aad-cell-country">Country</div><div className="aad-col aad-cell-assign">Assign</div></div>
          {!list.length && <div className="aad-empty-row">{q ? 'No doctor matches these words.' : 'There are no approved doctors yet.'}</div>}
          {list.map((d, i) => { const now = String(d.mongoId) === current, full = doctorDisplayName(d.name), no = d.doctorId || '-'; return (
            <div className={'aad-doctor-row' + (now ? ' aad-doctor-row--selected' : '')} key={d.id}>
              <div className="aad-cell aad-cell-sr">{i + 1}</div>
              <div className="aad-cell aad-cell-id">{no}</div>
              <div className="aad-cell aad-cell-name"><span className="aad-name-text">{full}</span>{d.email && <span className="aad-email">{d.email}</span>}<span className="aad-id-inline">ID: {no}</span></div>
              <div className="aad-cell-group"><div className="aad-cell aad-cell-specialty">{d.specialty || '-'}</div><div className="aad-cell aad-cell-country">{d.country || '-'}</div></div>
              <div className="aad-doctor-action"><button type="button" className={'aad-assign-btn ' + (now ? 'aad-assign-btn--current' : 'aad-assign-btn--primary')} aria-label={`${now ? 'Assigned' : 'Assign'} ${full}`} disabled={now || closed} onClick={() => assign(d)}>{now ? 'Assigned' : 'Assign'}</button></div>
            </div>); })}
        </div>
        <p className="aad-count">{list.length} of {doctors.length} approved doctors shown</p>
      </div>
    </div>
  );
}

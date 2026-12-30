import { useEffect, useMemo } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import AssignDoctor from './AssignDoctor.jsx';
import Bills from './Bills.jsx';
import CasePage, { useCase } from './CasePage.jsx';
import Cases from './Cases.jsx';
import { CONFIG } from './config.js';
import Frame from './Frame.jsx';
import NewCase from './NewCase.jsx';
import PortalProvider from './PortalProvider.jsx';
import { useSwitches } from './switchContext.js';
import TeamNow from './TeamNow.jsx';
import VideoLinks from './VideoLinks.jsx';

const PAGES = { cases: <Cases />, new: <NewCase />, bills: <Bills />, links: <VideoLinks /> };
// White label bookings open at the same address (their notifications link here). They keep the old page.
function One({ id, assign }) {
  const { old } = useSwitches(), { data, error } = useCase(id);
  if (error?.response?.data?.code === 'white_label_case') return old;
  if (!data && !error) return null;
  if (assign) return <AssignDoctor id={id} />;
  return <Frame><CasePage Now={TeamNow} /></Frame>;
}

// Our team's side, inside the admin dashboard. One address has the list, the other /new, /links, /bills or one case.
export default function TeamPortal() {
  const { admin } = useAdmin(), { video } = useSwitches(), { id } = useParams(), assign = /\/doctor\/?$/.test(useLocation().pathname);
  const me = useMemo(() => ({ id: admin?._id || admin?.id || '', company: 'Humancare', name: admin?.name || admin?.email || 'Admin', zone: CONFIG.homeZone }), [admin]);
  useEffect(() => { document.title = 'Partner cases, Humancare team'; }, [id]);
  if (id === 'all' || (id === 'links' && !video)) return <Navigate to={CONFIG.base.team} replace />;
  const page = PAGES[id || 'cases'];
  return <PortalProvider side="team" me={me}>{page ? <Frame>{page}</Frame> : <One id={id} assign={assign} />}</PortalProvider>;
}

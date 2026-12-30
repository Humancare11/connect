import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePartner } from '../../context/PartnerContext';
import { dropCase } from './caseDraft.js';
import CasePage from './CasePage.jsx';
import Cases from './Cases.jsx';
import Frame from './Frame.jsx';
import NewCase from './NewCase.jsx';
import { closePartnerAlerts, usePartnerAlerts } from './partnerAlerts.js';
import PartnerBills from './PartnerBills.jsx';
import PartnerNow from './PartnerNow.jsx';
import { myZone } from './places.js';
import PortalProvider from './PortalProvider.jsx';
import { useSwitches } from './switchContext.js';

const PAGES = { cases: <Cases />, case: <CasePage Now={PartnerNow} />, new: <NewCase />, bills: <PartnerBills /> };
const NAMES = { cases: 'Cases', case: 'Case', new: 'New case', bills: 'Bills' };

// The new partner dashboard. `page` comes from the address, see App.jsx.
export default function PartnerPortal({ page }) {
  const { partnerUser, partner, logout } = usePartner(), go = useNavigate(), { id } = useParams();
  const company = partner?.companyName || partnerUser?.name || 'Partner', name = partnerUser?.name || company, account = partnerUser?._id || partnerUser?.id || '';
  const me = useMemo(() => ({ id: account, company, name, zone: myZone() }), [account, company, name]);
  const { alerts } = useSwitches();
  usePartnerAlerts(alerts ? account : '');
  // No patient's name in the title: visit counters read it.
  useEffect(() => { document.title = `${NAMES[page]}, Humancare partner dashboard`; }, [page, id]);
  return <PortalProvider side="partner" me={me}><Frame onLogout={async () => { closePartnerAlerts(); dropCase(); await logout(); dropCase(); go('/partner-login', { replace: true }); }}>{PAGES[page]}</Frame></PortalProvider>;
}

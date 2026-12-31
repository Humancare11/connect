// The desktop layout's shared pieces (docs/design "desktop view"): the top menu that replaces the phone's tab bar, the
// page container, the visits table and the footer. Used only when useDesktop() is true; the phone screen never sees them.
import { Link, useLocation } from "react-router-dom";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { visitLine } from "../../utils/whiteLabel/consultationType";
import { initials } from "../../utils/whiteLabel/brand";
import { DESK_NAV, navSection, statusPill, visitAction, visitCare, visitTypeText } from "../../utils/whiteLabel/desktopLayout";
import { detectHost } from "../../utils/whiteLabel/hostBridge";
import { doctorLabel } from "../../utils/whiteLabel/visitStatus";
import { Bell } from "./WlParts";
import { useBase, whenText } from "./wlShared";

export const DeskFoot = () => <p className="dk-foot">Virtual care by Humancare Connect</p>;

// The page container (1200px) every desktop screen sits in, under the top menu.
export const DeskMain = ({ children }) => <main className="dk-wrap">{children}</main>;

export function DeskNav() {
  const { slug, session, close: closeHost } = useWhiteLabel();
  const base = useBase();
  const { pathname } = useLocation();
  const current = navSection(pathname, base);
  const partner = session?.partner?.name || "Humancare";
  const name = String(session?.user?.name || "").trim();
  // Inside a partner's website the host decides what closing means, as on the phone screen's Home bar.
  const showHostClose = detectHost() !== "none" && slug !== "humancare";
  return (
    <header className="dk-top">
      <nav className="dk-nav" aria-label={`${partner} app`}>
        <span className="dk-wm">{partner.toUpperCase()}</span>
        {DESK_NAV.map(([key, label, path]) => (
          <Link key={key} className="dk-link" to={path ? `${base}/${path}` : base} aria-current={current === key ? "page" : undefined}>
            {label}
          </Link>
        ))}
        <span className="dk-sp" />
        <Bell />
        {name && (
          <span className="dk-me">
            <span className="dk-av" aria-hidden="true">{initials(name)}</span>
            <span className="dk-name">{name}</span>
          </span>
        )}
        {showHostClose && (
          <button type="button" className="dk-ib" onClick={() => closeHost("user")} aria-label="Close virtual visit">
            ✕
          </button>
        )}
      </nav>
    </header>
  );
}

// Visits as the design's table (on the phone layout wlx-home.css stacks each row: label left, value right): Care, Doctor (and specialty), When, Type, Status, and the row's button.
export function VisitsTable({ items }) {
  const base = useBase();
  return (
    <div className="dk-card dk-scroll wh-vt">
      <table className="dk-table">
        <thead>
          <tr>
            <th scope="col">Care</th>
            <th scope="col">Doctor</th>
            <th scope="col">When</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="sr">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((card) => {
            const [pill, tone] = statusPill(card);
            const action = visitAction(card);
            return (
              <tr key={card.id}>
                <td data-l="Care"><b>{visitCare(card)}</b></td>
                <td data-l="Doctor"><span>
                  {card.doctorName ? doctorLabel(card.doctorName) : <span className="dk-e">Not yet</span>}
                  {card.specialty && (
                    <>
                      <br />
                      <span className="dk-mut dk-small">{card.specialty}</span>
                    </>
                  )}</span>
                </td>
                <td data-l="When">{whenText(card)}</td>
                <td data-l="Type">{visitTypeText(card)}</td>
                {visitLine(card.consultationType, card.visit) && <td data-l="Address" className="wh-addr">{visitLine(card.consultationType, card.visit)}</td>}
                <td data-l="Status"><span className={`dk-st s-${tone}`}>{pill}</span></td>
                <td className="dk-act">
                  <Link className="dk-sm" to={`${base}/${action.to}`} state={action.call ? { role: "user" } : undefined}>
                    {action.label}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

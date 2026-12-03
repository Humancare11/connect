import { Link, useLocation } from "react-router-dom";
import { getRouteSeo } from "../../seo/routes";
import { relatedLinksFor } from "../../seo/relatedLinks";
import "./RelatedLinks.css";

// A short block of crawlable links to neighbouring pages (src/seo/relatedLinks.js decides which), shown above the footer.
export function RelatedLinksBlock({ block }) {
  if (!block || !block.links.length) return null;
  return (
    <nav className="related-links" aria-label={block.heading}>
      <div className="related-links__inner">
        <h2 className="related-links__title">{block.heading}</h2>
        <ul className="related-links__list">
          {block.links.map((l) => (
            <li key={l.href}>
              <Link to={l.href} className="related-links__link">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

// Site-wide instance (App.jsx): pages of the SEO map get their block from their path; other pages get nothing.
export default function RelatedLinks() {
  const { pathname } = useLocation();
  return <RelatedLinksBlock block={relatedLinksFor(getRouteSeo(pathname).path)} />;
}

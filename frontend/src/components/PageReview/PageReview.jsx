import { useLocation } from "react-router-dom";
import { getRouteSeo } from "../../seo/routes";
import FAQ from "../FAQ/FAQ";
import "./PageReview.css";

// Optional fields of a page's SEO map entry (src/seo/routes.js), shown above the footer only when filled in:
//   reviewedBy    "Dr Jane Doe, MD"           medical reviewer (also schema.org reviewedBy)
//   lastReviewed  "2026-12-01"                 date of the last medical review (also schema.org lastReviewed)
//   references    [{ title, url }]             sources the page relies on
//   faq           [{ question, answer }]       extra questions, rendered with the shared FAQ component (FAQPage schema)
// All are empty today, so no page shows anything and the HTML is unchanged. check-seo validates them when present.
export default function PageReview() {
  const { pathname } = useLocation();
  const { entry, noindex } = getRouteSeo(pathname);
  if (!entry || noindex) return null;
  const { reviewedBy, lastReviewed, references, faq } = entry;
  const refs = Array.isArray(references) ? references.filter((r) => r && r.title && r.url) : [];
  const questions = Array.isArray(faq) ? faq.filter((q) => q && q.question && q.answer) : [];
  if (!reviewedBy && !lastReviewed && !refs.length && !questions.length) return null;

  return (
    <>
      {questions.length > 0 && (
        <FAQ badge="FAQ" title="Frequently Asked Questions" sections={[{ title: "", items: questions }]} />
      )}
      {(reviewedBy || lastReviewed || refs.length > 0) && (
        <aside className="page-review" aria-label="Medical review and references">
          <div className="page-review__inner">
            {(reviewedBy || lastReviewed) && (
              <p className="page-review__meta">
                {reviewedBy && (
                  <span>
                    Medically reviewed by <strong>{reviewedBy}</strong>
                  </span>
                )}
                {lastReviewed && (
                  <span>
                    Last reviewed <time dateTime={lastReviewed}>{lastReviewed}</time>
                  </span>
                )}
              </p>
            )}
            {refs.length > 0 && (
              <>
                <h2 className="page-review__title">References</h2>
                <ol className="page-review__refs">
                  {refs.map((r) => (
                    <li key={r.url}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        {r.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
}

import { useEffect, useState } from "react";
import api from "../api";
import "./Services.css";
import SEO from "../components/Seo";
import RetryButton from "../components/ui/RetryButton";
import PriceText from "../components/PriceText";
import { useSiteCurrency } from "../context/CurrencyContext";
import { servicePriceInfo } from "../utils/currencyDisplay";
import { usePrerendered } from "../seo/prerenderData";

function ServiceIcon({ icon, name }) {
  const value = String(icon || "").trim();

  if (/^(https?:)?\/\//.test(value) || value.startsWith("/") || value.startsWith("data:image/")) {
    return <img decoding="async" className="dynamic-service-icon-img" src={value} alt="" loading="lazy" />;
  }

  return (
    <span className="dynamic-service-icon-text" aria-hidden="true">
      {value || name?.charAt(0) || "S"}
    </span>
  );
}

export default function HealthcareAlternating() {
  // The services list is fetched at build time and is already in the prerendered HTML (scripts/prerender.mjs);
  // start from it, then refresh from the API as before.
  const prerenderedServices = usePrerendered("services:list");
  const hasPrerendered = Array.isArray(prerenderedServices) && prerenderedServices.length > 0;
  const [services, setServices] = useState(hasPrerendered ? prerenderedServices : []);
  const [loading, setLoading] = useState(!hasPrerendered);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  // The price of each service is shown in the visitor's currency (the server decides it), with a skeleton until it is known.
  const { currency, loading: currencyLoading } = useSiteCurrency();

  useEffect(() => {
    let active = true;

    api
      .get("/api/services")
      .then((res) => {
        if (active) setServices(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        // Keep the prerendered list on screen if the refresh fails.
        if (active && !hasPrerendered) setError("Services are not available right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt, hasPrerendered]);

  return (
    <>
      <SEO />
      <div className="ha-page">
        <section>
          <div className="ms-hero">
            <div className="ms-hero-inner">
              <h1>Our Healthcare Services</h1>
              <p>Reliable, fast & professional medical support available anytime, anywhere.</p>
            </div>
          </div>
        </section>

        <div className="dynamic-services-main">
          {loading ? (
            <p className="dynamic-services-state">Loading services...</p>
          ) : error ? (
            <div className="dynamic-services-state">
              <p>{error}</p>
              <RetryButton
                onRetry={() => {
                  setError("");
                  setLoading(true);
                  setAttempt((n) => n + 1);
                }}
              />
            </div>
          ) : services.length === 0 ? (
            <p className="dynamic-services-state">No services are available yet.</p>
          ) : (
            <section className="dynamic-services-grid" aria-label="Healthcare services">
              {services.map((service) => (
                <article className="dynamic-service-card" key={service._id}>
                  <div className="dynamic-service-icon">
                    <ServiceIcon icon={service.icon} name={service.name} />
                  </div>
                  <div>
                    <h2>{service.name}</h2>
                    <p className="dynamic-service-description">{service.description}</p>
                    <p>
                      <PriceText info={servicePriceInfo({ record: service, currency, currencyLoading })} />
                    </p>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

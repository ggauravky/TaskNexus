import { useEffect, useState } from "react";
import api from "../services/api";
import PublicSiteLayout from "../components/marketing/PublicSiteLayout";
import { EmailReceipt, PublicField, PublicFormError, usePublicSubmission } from "../components/marketing/PublicForm";

const defaultForm = {
  fullName: "",
  email: "",
  phone: "",
  serviceSlug: "",
  preferredDate: "",
  preferredTime: "",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Calcutta",
  notes: "",
};

function localDate() {
  const today = new Date();
  return [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
}

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [formData, setFormData] = useState(defaultForm);
  const [receipt, setReceipt] = useState(null);
  const { submit, pending, error } = usePublicSubmission("/public/services/book", "Unable to record your service request right now.");

  useEffect(() => {
    const controller = new AbortController();
    api.get("/public/services/catalog", { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(data?.data)) throw new Error("Unexpected service catalog");
      const catalog = data.data;
      setServices(catalog);
      setFormData((previous) => ({
        ...previous,
        serviceSlug: catalog.some(({ slug }) => slug === previous.serviceSlug) ? previous.serviceSlug : catalog[0]?.slug || "",
      }));
      setCatalogStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogStatus("error");
    });
    return () => controller.abort();
  }, [attempt]);

  const selected = services.find(({ slug }) => slug === formData.serviceSlug);
  const handleChange = ({ target: { name, value } }) => setFormData((previous) => ({ ...previous, [name]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selected || catalogStatus !== "ready") return;
    setReceipt(null);
    const response = await submit({
      ...formData,
      fullName: formData.fullName.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      notes: formData.notes.trim(),
    });
    if (!response) return;
    setReceipt(response.data || {});
    setFormData((previous) => ({ ...defaultForm, serviceSlug: previous.serviceSlug, timezone: previous.timezone }));
  }

  const booking = receipt?.booking;

  return (
    <PublicSiteLayout title="TaskNexus services" subtitle="Choose a session and send your preferred time. Availability is confirmed separately.">
      {catalogStatus !== "ready" || !services.length ? (
        <div className="public-catalog-state" aria-live="polite">
          {catalogStatus === "loading" && <p>Loading services…</p>}
          {catalogStatus === "ready" && <p>There are no services listed right now.</p>}
          {catalogStatus === "error" && <><p>We couldn’t load the service catalog.</p>
            <button className="team-button-secondary mt-3" type="button" onClick={() => { setCatalogStatus("loading"); setAttempt((value) => value + 1); }}>Try again</button></>}
        </div>
      ) : (
        <div className="public-columns">
          <fieldset>
            <legend className="public-section-title">Choose a service</legend>
            <a href="#service-request" className="public-form-jump">Go to the request form</a>
            {services.map((service) => (
              <div className="public-service" key={service.slug}>
                <label>
                  <input type="radio" name="serviceSlug" value={service.slug} checked={selected?.slug === service.slug} onChange={handleChange} disabled={pending} />
                  {service.name}
                </label>
                <p className="public-service-meta"><span>{service.durationLabel}</span><span>Starting at <strong>{service.priceLabel}</strong></span></p>
                <p>{service.fullDescription}</p>
                {service.highlights?.length > 0 && <ul>{service.highlights.map((item) => <li key={item}>{item}</li>)}</ul>}
              </div>
            ))}
          </fieldset>
          <div>
            <div aria-live="polite">
              {receipt && <section className="public-receipt" aria-labelledby="booking-receipt">
                <h2 id="booking-receipt">Request recorded</h2>
                {booking && <dl>
                  <div><dt>Service</dt><dd>{booking.service_snapshot?.name}</dd></div>
                  <div><dt>Preferred time</dt><dd>{booking.preferred_date} at {booking.preferred_time} ({booking.timezone})</dd></div>
                  <div><dt>Request ID</dt><dd>{booking.booking_id}</dd></div>
                  <div><dt>Session reference</dt><dd>{booking.session_id}</dd></div>
                </dl>}
                <EmailReceipt label="The request summary email" result={receipt.emailResults?.customer} />
              </section>}
            </div>
            <form id="service-request" tabIndex={-1} className="public-form" onSubmit={handleSubmit} aria-labelledby="booking-heading">
              <div>
                <h2 id="booking-heading">Request a session</h2>
                <p>{selected?.name}. No payment is collected.</p>
              </div>
              <div className="public-field-pair">
                <PublicField label="Full name" name="fullName" autoComplete="name" minLength={2} maxLength={120} value={formData.fullName} onChange={handleChange} required />
                <PublicField label="Email" name="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
              </div>
              <PublicField label="Phone (optional)" name="phone" type="tel" autoComplete="tel" maxLength={30} value={formData.phone} onChange={handleChange} />
              <div className="public-field-pair">
                <PublicField label="Preferred date" name="preferredDate" type="date" min={localDate()} value={formData.preferredDate} onChange={handleChange} required />
                <PublicField label="Preferred time" name="preferredTime" type="time" value={formData.preferredTime} onChange={handleChange} required />
              </div>
              <PublicField label="Timezone" name="timezone" maxLength={80} value={formData.timezone} onChange={handleChange} required />
              <PublicField label="Notes (optional)">
                <textarea className="input" name="notes" maxLength={1200} rows={3} value={formData.notes} onChange={handleChange} />
              </PublicField>
              <button type="submit" disabled={pending || !selected} className="team-button-primary justify-center">
                {pending ? "Recording request…" : selected?.ctaLabel || "Request service"}
              </button>
              <PublicFormError error={error} />
            </form>
          </div>
        </div>
      )}
    </PublicSiteLayout>
  );
}

import { useState } from "react";
import PublicSiteLayout from "../components/marketing/PublicSiteLayout";
import { EmailReceipt, PublicField, PublicFormError, usePublicSubmission } from "../components/marketing/PublicForm";

const presetAmounts = [10, 25, 50, 100];
const initialForm = { fullName: "", email: "", amount: 25, currency: "USD", message: "" };

function amountLabel(amount, currency) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount));
  } catch {
    return [currency, amount].join(" ");
  }
}

export default function SupportJarPage() {
  const [formData, setFormData] = useState(initialForm);
  const [receipt, setReceipt] = useState(null);
  const { submit, pending, error } = usePublicSubmission("/public/support-jar", "Unable to record support right now.");
  const handleChange = ({ target: { name, value } }) => setFormData((previous) => ({ ...previous, [name]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setReceipt(null);
    const response = await submit({
      ...formData,
      fullName: formData.fullName.trim(),
      email: formData.email.trim().toLowerCase(),
      amount: Number(formData.amount),
      currency: formData.currency.trim().toUpperCase(),
      message: formData.message.trim(),
    });
    if (!response) return;
    setReceipt(response.data || {});
    setFormData(initialForm);
  }

  const { amount, currency } = formData;
  const contribution = receipt?.contribution;

  return (
    <PublicSiteLayout title="Support Jar" subtitle="If TaskNexus helped you, you can leave a note and record a non-binding pledge.">
      <div className="public-columns public-support-columns">
        <section className="public-support-note" aria-labelledby="pledge-explainer">
          <h2 id="pledge-explainer" className="public-section-title">How the pledge works</h2>
          <p>The jar records your intended amount and any note you leave. No payment method is requested and no money changes hands.</p>
        </section>
        <div>
          <div aria-live="polite">
            {receipt && <section className="public-receipt" aria-labelledby="pledge-receipt">
              <h2 id="pledge-receipt">Support pledge recorded</h2>
              <p>{contribution ? "We recorded " + amountLabel(contribution.amount, contribution.currency) + ". " : ""}No payment was processed.</p>
              <EmailReceipt label="The thank-you email" result={receipt.emailResults?.supporter} />
            </section>}
          </div>
          <form className="public-form" onSubmit={handleSubmit} aria-labelledby="pledge-heading">
            <h2 id="pledge-heading">Record a pledge</h2>
            <div className="public-field-pair">
              <PublicField label="Full name" name="fullName" autoComplete="name" minLength={2} maxLength={120} value={formData.fullName} onChange={handleChange} required />
              <PublicField label="Email" name="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
            </div>
            <fieldset>
              <legend>Suggested pledge amounts</legend>
              <div className="public-amounts">
                {presetAmounts.map((preset) => (
                  <button key={preset} type="button" className="team-button-secondary" aria-pressed={Number(amount) === preset}
                    onClick={() => setFormData((previous) => ({ ...previous, amount: preset }))}>
                    {currency} {preset}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="public-field-pair">
              <PublicField label="Pledge amount" name="amount" type="number" inputMode="decimal" min="1" step=".01" value={amount} onChange={handleChange} required />
              <PublicField label="Currency" name="currency" maxLength={3} pattern="[A-Za-z]{3}" title="Three-letter currency code" value={currency} onChange={handleChange} required />
            </div>
            <PublicField label="Message (optional)">
              <textarea className="input" name="message" maxLength={1000} rows={3} value={formData.message} onChange={handleChange} />
            </PublicField>
            <button type="submit" disabled={pending} className="team-button-primary justify-center">
              {pending ? "Recording pledge…" : "Record pledge"}
            </button>
            <PublicFormError error={error} />
          </form>
        </div>
      </div>
    </PublicSiteLayout>
  );
}

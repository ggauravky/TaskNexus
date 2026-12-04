import { useState } from "react";
import { Link } from "react-router-dom";
import PublicSiteLayout from "../components/marketing/PublicSiteLayout";
import { EmailReceipt, PublicField, PublicFormError, usePublicSubmission } from "../components/marketing/PublicForm";

const articles = [
  {
    title: "How clear ownership reduces coordination drag",
    category: "Operations",
    summary:
      "Why work moves more predictably when the brief, owner, review step, and next action are visible in one place.",
    body:
      "Start by naming one accountable owner and one review point for each task. Keep decisions beside the work instead of splitting them across private messages. A small amount of visible structure usually prevents more delay than another status meeting.",
  },
  {
    title: "The hidden cost of unclear handoffs",
    category: "Execution",
    summary:
      "A practical look at how vague briefs, missing review gates, and weak status ownership slow down delivery more than most teams realize.",
    body:
      "A useful handoff states the outcome, constraints, due date, source material, and definition of done. If any of those are missing, the receiver must guess or pause for clarification. A short checklist makes that uncertainty visible before work begins.",
  },
  {
    title: "What a calm task workflow looks like",
    category: "Systems",
    summary:
      "A starter model for teams that want less status-chasing, clearer priorities, and cleaner movement from request to finished output.",
    body:
      "Use a small set of meaningful states, make due work easy to find, and reserve notifications for changes that require attention. The goal is not more dashboards; it is a reliable answer to what is happening, who owns it, and what comes next.",
  },
];

export default function BlogPage() {
  const [email, setEmail] = useState("");
  const [receipt, setReceipt] = useState(null);
  const { submit, pending, error } = usePublicSubmission("/public/newsletter/subscribe", "Unable to subscribe right now.");

  async function handleSubmit(event) {
    event.preventDefault();
    const response = await submit({ email: email.trim().toLowerCase() });
    if (!response) return;
    setReceipt(response);
    setEmail("");
  }

  return (
    <PublicSiteLayout title="TaskNexus Journal" subtitle="Practical notes on ownership, handoffs, and how teams deliver work.">
      <div className="public-columns">
        <section className="public-articles" aria-label="Journal articles">
          {articles.map((article) => (
            <article key={article.title}>
              <h2>{article.title}</h2>
              <p className="article-category">{article.category}</p>
              <p>{article.summary}</p>
              <details>
                <summary aria-label={"Read note: " + article.title}>Read note</summary>
                <p>{article.body}</p>
              </details>
            </article>
          ))}
        </section>
        <form className="public-form" onSubmit={handleSubmit} aria-labelledby="newsletter-heading">
          <div>
            <h2 id="newsletter-heading">Get the journal by email</h2>
            <p>Practical notes on delivery and occasional TaskNexus updates.</p>
          </div>
          <PublicField label="Email address" name="email" type="email" autoComplete="email" required value={email}
            onChange={(event) => { setEmail(event.target.value); setReceipt(null); }} />
          <button type="submit" disabled={pending} className="team-button-primary justify-center">
            {pending ? "Subscribing…" : "Subscribe"}
          </button>
          <PublicFormError error={error} />
          <div className="public-response" role="status">
            {receipt && <><p>{receipt.message || "Subscribed successfully."}</p>
              <EmailReceipt label="The welcome email" result={receipt.data?.emailResults?.subscriber} /></>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--tn-border)] pt-3 text-sm text-[var(--tn-text-secondary)]">
            <Link className="underline underline-offset-4" to="/services">Explore services</Link>
            <Link className="underline underline-offset-4" to="/support-jar">Support Jar</Link>
          </div>
        </form>
      </div>
    </PublicSiteLayout>
  );
}

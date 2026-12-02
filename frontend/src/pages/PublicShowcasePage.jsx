import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { PortfolioLayout, usePortfolioMetadata } from "../components/profile/PortfolioLayout";
import ShowcaseNarrative from "../components/proof/ShowcaseNarrative";
import "../components/profile/identity.css";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { safeProofTarget } from "../utils/proof";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

export default function PublicShowcasePage() {
  const { teamSlug, projectSlug } = useParams();
  const path = `/showcase/${encodeURIComponent(teamSlug)}/${encodeURIComponent(projectSlug)}`;
  return <ShowcasePage key={path} path={path} />;
}

function ShowcasePage({ path }) {
  const load = useCallback((signal) => api.get(path, { signal }).then(({ data }) => data.data), [path]);
  const resource = useWorkspaceLoader(load, { fallback: "The showcase could not be loaded." });
  const data = resource.data;
  const unavailable = resource.status === 404 || resource.status === 403;
  const seo = data?.seo;
  const canonical = safeProofTarget(seo?.canonical)?.startsWith("/showcase/") ? seo.canonical : path;
  usePortfolioMetadata({
    title: seo?.title || (!resource.loading ? "Showcase unavailable | TaskNexus" : null),
    description: seo?.description,
    path: data ? canonical : null,
    image: safeHttpsUrl(seo?.image),
    unavailable: unavailable || Boolean(resource.error),
  });

  return <PortfolioLayout>
    {resource.loading ? <p className="portfolio-state" role="status">Loading showcase…</p>
      : unavailable ? <div className="portfolio-head portfolio-state"><h1>Showcase unavailable</h1>
        <p className="portfolio-copy">This project is private, unpublished, or does not exist.</p><Link to="/">Back to TaskNexus</Link></div>
      : resource.error || !data ? <div className="portfolio-head portfolio-state"><h1>Could not load showcase</h1>
        <p className="portfolio-copy" role="alert">The showcase service is temporarily unavailable.</p>
        <div><button type="button" className="portfolio-button" onClick={() => resource.refresh()}>Retry</button></div></div>
      : <ShowcaseNarrative data={data} path={canonical} />}
  </PortfolioLayout>;
}

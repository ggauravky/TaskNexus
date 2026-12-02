import { useEffect, useState } from "react";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";
import PublicNavigation from "../marketing/PublicNavigation";
import { SITE_URL } from "../../utils/constants";

export function PortfolioLayout({ children }) {
  return <div className="portfolio-shell"><a className="sr-only focus:not-sr-only portfolio-skip" href="#portfolio-content">Skip to content</a><header className="portfolio-nav"><PublicNavigation dark showNexusMark /></header>
    <main className="portfolio-page" id="portfolio-content" tabIndex="-1">{children}</main>
  </div>;
}

export function PortfolioSection({ title, headingAs: Heading = "h2", children }) {
  return <section className="portfolio-section"><Heading>{title}</Heading>{children}</section>;
}

export function ShareLinkButton({ path }) {
  const [status, setStatus] = useState("");
  const url = new URL(path, SITE_URL).href;
  async function copy() {
    try { await navigator.clipboard.writeText(url); setStatus("Link copied."); }
    catch { setStatus("Copy the link below."); }
  }
  return <div className="portfolio-actions">
    <button type="button" className="portfolio-button" onClick={copy}>Copy link</button>
    <span role="status" className="portfolio-kicker identity-share-status">{status}</span>
    {status === "Copy the link below." && <input className="team-input" aria-label="Shareable link" readOnly value={url} onFocus={(event) => event.target.select()} />}
  </div>;
}

export function usePortfolioMetadata({ title, description, path, image, unavailable }) {
  useEffect(() => {
    if (!title && !unavailable) return undefined;
    const oldTitle = document.title;
    if (title) document.title = title;
    const oldAttributes = [];
    const set = (selector, attr, value) => {
      const node = document.querySelector(selector);
      if (!node || !value) return;
      oldAttributes.push([node, attr, node.getAttribute(attr), value]);
      node.setAttribute(attr, value);
    };
    set('meta[name="description"]', "content", description);
    for (const prefix of ["og", "twitter"]) {
      const attr = prefix === "og" ? "property" : "name";
      set(`meta[${attr}="${prefix}:title"]`, "content", title);
      set(`meta[${attr}="${prefix}:description"]`, "content", description);
    }
    if (path) {
      const shareImage = safeHttpsUrl(image) || new URL("/og-image.png", SITE_URL).href;
      set('meta[property="og:image"]', "content", shareImage);
      set('meta[name="twitter:image"]', "content", shareImage);
      set('meta[name="twitter:card"]', "content", image ? "summary_large_image" : "summary");
      const url = new URL(path, SITE_URL).href;
      set('link[rel="canonical"]', "href", url);
      set('meta[property="og:url"]', "content", url);
    }
    if (unavailable) set('meta[name="robots"]', "content", "noindex, nofollow");
    return () => {
      if (title && document.title === title) document.title = oldTitle;
      for (const [node, attr, original, value] of oldAttributes) {
        if (node.getAttribute(attr) !== value) continue;
        if (original === null) node.removeAttribute(attr);
        else node.setAttribute(attr, original);
      }
    };
  }, [description, image, path, title, unavailable]);
}

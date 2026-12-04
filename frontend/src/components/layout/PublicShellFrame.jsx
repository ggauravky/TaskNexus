import PublicNavigation from "../marketing/PublicNavigation";

export default function PublicShellFrame({ children }) {
  return (
    <div className="app-shell min-h-[100dvh] bg-[var(--tn-bg)] text-[var(--tn-text)]">
      <a className="workspace-skip" href="#public-workspace-content">Skip to content</a>
      <header className="app-shell-header"><PublicNavigation /></header>
      <div id="public-workspace-content" className="app-shell-content" tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}

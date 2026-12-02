import { RotateCcw } from "lucide-react";

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="market-setting-toggle">
      <span><strong>{label}</strong><small>{description}</small></span>
      <input type="checkbox" checked={Boolean(checked)} onChange={onChange} />
    </label>
  );
}

export default function DashboardSettings({
  preferences, togglePreference, setPreference, resetPreferences, savingPreferences, syncError,
}) {
  return (
    <div className="market-settings">
      {syncError && <p className="market-dialog-error" role="status">{syncError}</p>}
      <section aria-labelledby="workspace-settings-display">
        <h3 id="workspace-settings-display">Display</h3>
        <Toggle label="Compact task rows" description="Reduce spacing in task tables." checked={preferences.compactCards} onChange={() => togglePreference("compactCards")} />
        <Toggle label="Hide financial amounts" description="Mask recorded budgets, spending, and earnings." checked={preferences.hideFinancials} onChange={() => togglePreference("hideFinancials")} />
        <Toggle label="Show progress bars" description="Show a visual bar alongside the reported percentage." checked={preferences.showProgressBars} onChange={() => togglePreference("showProgressBars")} />
      </section>
      <section aria-labelledby="workspace-settings-data">
        <h3 id="workspace-settings-data">Task lists and refresh</h3>
        <label className="market-setting-toggle"><strong>Default sort</strong>
          <select value={preferences.defaultTaskSort === "oldest" ? "oldest" : "newest"} onChange={(event) => setPreference("defaultTaskSort", event.target.value)}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          </select>
        </label>
        <Toggle label="Auto refresh" description="Periodically update the open dashboard view." checked={preferences.autoRefresh} onChange={() => togglePreference("autoRefresh")} />
        {preferences.autoRefresh && <label className="market-setting-toggle"><strong>Refresh interval (seconds)</strong>
          <input type="number" min="30" max="900" value={preferences.autoRefreshSeconds} onChange={(event) => setPreference("autoRefreshSeconds", Math.max(30, Math.min(900, Number(event.target.value) || 30)))} />
        </label>}
      </section>
      <footer className="market-settings-footer">
        <p role="status">{savingPreferences ? "Saving preferences…" : "Preferences sync to your account."}</p>
        <button type="button" disabled={savingPreferences} onClick={resetPreferences} className="market-button"><RotateCcw size={16} aria-hidden="true" /> Reset</button>
      </footer>
    </div>
  );
}

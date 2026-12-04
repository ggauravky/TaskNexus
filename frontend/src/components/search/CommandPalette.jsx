import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Dialog from "../common/Dialog";
import useGlobalSearch from "../../hooks/useGlobalSearch";
import {
  SEARCH_GROUP_ORDER,
  flattenPaletteOptions,
  nextPaletteIndex,
  quickActionsFor,
  safeCommandTarget,
} from "../../utils/commandPalette";
import SearchResultGroup from "./SearchResultGroup";

const labels = Object.freeze({
  actions: "Quick actions",
  teams: "Teams",
  projects: "Projects",
  people: "People",
  hackathons: "Hackathons",
  opportunities: "Opportunities",
  organizations: "Organizations",
  tasks: "Marketplace tasks",
});

const CommandPalette = ({ onClose, role }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  const search = useGlobalSearch(query, true);
  const searching = normalizedQuery.length >= 2 && (search.query !== normalizedQuery || search.loading);
  const searchError = search.query === normalizedQuery ? search.error : null;
  const actions = useMemo(
    () => (normalizedQuery.length < 2 ? quickActionsFor(role) : []),
    [normalizedQuery.length, role],
  );
  const options = useMemo(
    () => flattenPaletteOptions(actions, normalizedQuery.length >= 2 && !searching ? search.groups : {}),
    [actions, normalizedQuery.length, search.groups, searching],
  );

  useEffect(() => {
    setActiveIndex(options.length ? 0 : -1);
  }, [options]);

  const select = (option) => {
    const target = safeCommandTarget(option?.target);
    if (!target) return;
    onClose();
    navigate(target);
  };
  const onKeyDown = (event) => {
    if (options.length && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const next = nextPaletteIndex(activeIndex, event.key, options.length);
      setActiveIndex(next);
      document.getElementById(`command-option-${next}`)?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      select(options[activeIndex]);
    }
  };
  const indexedOptions = options.map((option, index) => ({ option, index }));
  const visibleGroups = ["actions", ...SEARCH_GROUP_ORDER]
    .map((group) => ({ group, options: indexedOptions.filter((entry) => entry.option.group === group) }))
    .filter((entry) => entry.options.length);
  const resultCount = options.filter((option) => option.kind === "result").length;
  const announcement = searchError
    ? searchError
    : normalizedQuery.length < 2
      ? "Quick actions available"
      : searching ? "Searching" : `${resultCount} search result${resultCount === 1 ? "" : "s"}`;

  return (
    <Dialog onClose={onClose} titleId="command-palette-title" descriptionId="command-palette-description" panelClassName="command-palette-panel overflow-hidden">
      <div className="command-palette-header">
        <div className="flex items-center gap-3">
          <Search className="h-5 w-5 shrink-0 text-[#828fff]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 id="command-palette-title" className="sr-only">Search TaskNexus</h2>
            <p id="command-palette-description" className="sr-only">Search navigation and authorized workspace records</p>
            <input
              autoFocus
              role="combobox"
              aria-label="Search TaskNexus"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls="command-palette-listbox"
              aria-activedescendant={options[activeIndex] ? `command-option-${activeIndex}` : undefined}
              className="command-palette-input"
              value={query}
              placeholder="Search TaskNexus"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
            />
          </div>
          <button type="button" onClick={onClose} className="team-icon-button" aria-label="Close search">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      <div className="command-palette-results">
        {searching ? (
          <p className="command-palette-state" aria-hidden="true">Searching…</p>
        ) : null}
        {normalizedQuery.length >= 2 && searchError ? (
          <div className="command-palette-state">
            <p>{searchError}</p>
            <button type="button" className="team-button-secondary mt-3" onClick={search.retry}>Try again</button>
          </div>
        ) : null}
        <div id="command-palette-listbox" role="listbox" aria-label="Search results" aria-busy={searching}
          hidden={!visibleGroups.length}>
          {visibleGroups.map(({ group, options: groupOptions }) => (
          <SearchResultGroup
            key={group}
            label={labels[group]}
            options={groupOptions}
            activeIndex={activeIndex}
            query={normalizedQuery}
            onActive={setActiveIndex}
            onSelect={select}
          />
          ))}
        </div>
        {normalizedQuery.length >= 2 && !searching && !searchError && resultCount === 0 ? (
          <div className="command-palette-state">
            <p className="font-medium text-[#d0d6e0]">No results found</p>
            <p className="mt-1 text-sm text-[var(--tn-text-muted)]">Try a more specific name or title.</p>
          </div>
        ) : null}
      </div>
      <div className="command-palette-footer" aria-hidden="true">
        <span>↑↓ navigate</span><span>↵ open</span><span>Esc close</span>
      </div>
    </Dialog>
  );
};

export default CommandPalette;

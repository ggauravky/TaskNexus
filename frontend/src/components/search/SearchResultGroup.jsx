function Match({ text, query }) {
  const index = query.length > 1 ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index < 0) return text;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
}

const SearchResultGroup = ({ label, options, activeIndex, query, onActive, onSelect }) => {
  if (!options.length) return null;
  const labelId = `command-group-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div role="group" aria-labelledby={labelId} className="command-palette-group">
      <h3 id={labelId} className="command-palette-group-label">{label}</h3>
      <div className="grid gap-1">
        {options.map(({ option, index }) => (
          <button
            id={`command-option-${index}`}
            key={`${option.kind}-${option.group}-${option.id}-${option.target}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={activeIndex === index}
            className={`command-palette-option ${activeIndex === index ? "is-active" : ""}`}
            onMouseMove={() => onActive(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(option)}
          >
            <span className="min-w-0 text-left">
              <span className="block truncate text-sm font-medium text-[var(--tn-text)]"><Match text={option.title} query={query} /></span>
              {option.subtitle ? <span className="mt-0.5 block truncate text-xs text-[var(--tn-text-muted)]"><Match text={option.subtitle} query={query} /></span> : null}
            </span>
            {option.status ? <span className="team-chip shrink-0 capitalize">{option.status.replaceAll("_", " ")}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SearchResultGroup;

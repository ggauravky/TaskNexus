export function workspaceSection(search, sections, fallback) {
  const requested = new URLSearchParams(search).get("tab");
  return sections.some(([id]) => id === requested) ? requested : fallback;
}

export function workspaceSectionSearch(search, section, fallback) {
  const params = new URLSearchParams(search);
  if (section === fallback) params.delete("tab");
  else params.set("tab", section);
  return params.toString();
}

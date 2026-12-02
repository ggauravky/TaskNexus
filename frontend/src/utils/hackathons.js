export const HACKATHON_STATUS_LABELS = {
  upcoming: "Upcoming", registration_open: "Registration open", active: "Active",
  submission_closed: "Submissions closed", completed: "Completed", archived: "Archived",
};
export const HACKATHON_MODE_LABELS = { online: "Online", offline: "In person", hybrid: "Hybrid" };
export const REQUIREMENT_LABELS = {
  project_title: "Project title", project_description: "Project description", repository: "Repository",
  demo: "Demo", presentation: "Presentation / deck", video: "Video", team_confirmed: "Team confirmed",
  required_form: "Required form completed", submission_url: "Final submission URL",
};
export const formatHackathonDate = (value, options = {}) => value ? new Intl.DateTimeFormat(undefined, options.dateOnly ? {
  year: "numeric", month: "short", day: "numeric",
} : {
  year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
}).format(new Date(value)) : "Not specified";
export const apiError = (error, fallback = "Something went wrong") => error.response?.data?.error?.message || fallback;

export function submissionHasEdits(form, saved) {
  const fields = { repositoryUrl: "repository_url", demoUrl: "demo_url", presentationUrl: "presentation_url", videoUrl: "video_url", submissionUrl: "submission_url" };
  if (Object.entries(fields).some(([input, field]) => (form[input] || "") !== (saved?.[field] || ""))) return true;
  const savedChecklist = new Map((saved?.checklist || []).map((item) => [item.type, Boolean(item.completed)]));
  const editedChecklist = new Map((form.checklist || []).map((item) => [item.type, Boolean(item.completed)]));
  return [...new Set([...savedChecklist.keys(), ...editedChecklist.keys()])]
    .some((type) => Boolean(savedChecklist.get(type)) !== Boolean(editedChecklist.get(type)));
}

export function hackathonSubmissionsOpen(event, now = Date.now()) {
  return !["submission_closed", "completed", "archived"].includes(event.status)
    && (!event.submission_deadline || new Date(event.submission_deadline).getTime() >= now);
}

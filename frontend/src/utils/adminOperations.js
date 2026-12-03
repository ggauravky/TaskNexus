const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const validAdminId = (value) => typeof value === "string" && uuidPattern.test(value);
export const adminTaskPath = (id) => validAdminId(id) ? `/tasks/${id.toLowerCase()}` : null;
export const isAdminAccessLost = (status) => status === 401 || status === 403;
export const canReviewTask = (task) => validAdminId(task?.id) && task.status === "submitted";
export const ACCOUNT_STATUS = { active: "Active", suspended: "Suspended", blocked: "Blocked" };
export const ACCOUNT_ROLES = { client: "Client", freelancer: "Freelancer", admin: "Administrator" };

export const canChangeAccount = (account, viewerId, next) =>
  validAdminId(account?.id) && account.id !== viewerId && account.role !== "admin"
  && (next === undefined || (Object.hasOwn(ACCOUNT_STATUS, next) && next !== account.status));

export const metricNumber = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
export const numberLabel = (value) => metricNumber(value)?.toLocaleString() ?? "Unavailable";
export const adminStatusLabel = (value) => {
  if (value === "client_revision") return "Client revision";
  const label = (value || "Unknown").replaceAll("_", " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export function queueCount(byStatus, ...statuses) {
  if (!Array.isArray(byStatus)) return null;
  let count = 0;
  for (const status of statuses) {
    const row = byStatus.find((item) => item.status === status);
    if (row && metricNumber(row.count) === null) return null;
    count += row?.count ?? 0;
  }
  return count;
}

export function adminPageNumber(value) {
  const page = /^\d{1,8}$/.test(value || "") ? Number(value) : 1;
  return Math.max(1, page);
}

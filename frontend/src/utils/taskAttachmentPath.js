export function taskAttachmentPath(taskId, value) {
  if (!taskId || typeof value !== "string") return null;
  try {
    const url = new URL(value, "https://tasknexus.invalid");
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const path = url.pathname.replace(/^\/api(?=\/)/, "");
    const prefix = "/tasks/" + encodeURIComponent(taskId) + "/attachments/";
    if (!path.startsWith(prefix)) return null;
    const filename = path.slice(prefix.length);
    if (!filename || /[/\\]/.test(filename) || /%(?:2f|5c|00|25)/i.test(filename)) return null;
    return path;
  } catch {
    return null;
  }
}

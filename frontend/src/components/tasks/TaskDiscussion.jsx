import TaskCollaborationPanel from "../common/TaskCollaborationPanel";
import { DashboardSection } from "../dashboard/DashboardWorkspace";

const sections = Object.freeze(["comments"]);

export default function TaskDiscussion({ workspace, onWorkspaceChanged, refreshKey }) {
  return <DashboardSection title="Discussion and attachments">
    <div className="collab-section-body">
      <TaskCollaborationPanel task={workspace.task} sections={sections} title="Discussion and attachments"
        authoritativePermissions={workspace.permissions} onPermissionChange={onWorkspaceChanged} refreshKey={refreshKey} workspaceStyle hideTitle />
    </div>
  </DashboardSection>;
}

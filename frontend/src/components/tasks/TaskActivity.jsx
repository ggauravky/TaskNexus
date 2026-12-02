import TaskCollaborationPanel from "../common/TaskCollaborationPanel";
import { DashboardSection } from "../dashboard/DashboardWorkspace";

const sections = Object.freeze(["activity"]);

export default function TaskActivity({ workspace, onWorkspaceChanged, refreshKey }) {
  return <DashboardSection title="Recorded task activity">
    <div className="collab-section-body">
      <TaskCollaborationPanel task={workspace.task} sections={sections} title="Recorded task activity"
        authoritativePermissions={workspace.permissions} onPermissionChange={onWorkspaceChanged} refreshKey={refreshKey} workspaceStyle hideTitle />
    </div>
  </DashboardSection>;
}

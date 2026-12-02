import { X } from "lucide-react";
import Dialog from "../common/Dialog";
import DashboardSettings from "../common/DashboardSettings";

const WorkspaceSettingsDialog = ({ open, onClose, role, settings }) => {
  if (!open) return null;
  return (
    <Dialog onClose={onClose} titleId={`${role}-workspace-settings-title`} panelClassName="market-dialog max-w-4xl">
      <div className="market-dialog-heading">
        <div>

          <h2 id={`${role}-workspace-settings-title`}>Workspace preferences</h2>
        </div>
        <button type="button" onClick={onClose} className="market-button market-icon-button" aria-label="Close workspace settings"><X className="h-4 w-4" aria-hidden="true" /></button>
      </div>
      <DashboardSettings {...settings} />
    </Dialog>
  );
};

export default WorkspaceSettingsDialog;

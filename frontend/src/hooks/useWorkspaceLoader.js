import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createDashboardRequest } from "../utils/dashboardRequest";
import { apiError } from "../utils/marketplace";
import { shouldClearWorkspaceForStatus } from "../utils/taskWorkspacePermissions";

export function useWorkspaceLoader(load, { keepData, keepOnError = false, fallback }) {
  const [runner] = useState(createDashboardRequest);
  const [state, setState] = useState({ data: null, loading: true, error: "", status: null });

  const active = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; runner.cancel(); };
  }, [runner, load]);
  const refresh = useCallback(({ discard = false } = {}) => {
    if (!active.current) return null;
    setState((previous) => ({ ...previous, data: keepData && !discard ? previous.data : null, loading: true, error: "" }));
    return runner.run(load,
      (data) => setState({ data, loading: false, error: "", status: null }),
      (error) => {
        const status = error.response?.status || null;
        setState((previous) => ({
          data: keepOnError && !shouldClearWorkspaceForStatus(status) ? previous.data : null,
          loading: false,
          error: apiError(error, fallback),
          status,
        }));
      });
  }, [fallback, keepData, keepOnError, load, runner]);
  useEffect(() => { refresh(); }, [refresh]);

  return { ...state, refresh, cancel: runner.cancel };
}

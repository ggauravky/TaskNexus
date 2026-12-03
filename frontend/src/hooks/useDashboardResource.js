import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import api from "../services/api";
import { createDashboardRequest } from "../utils/dashboardRequest";
import { apiError } from "../utils/marketplace";

export function useDashboardResource(path, { enabled = true, params, errorMessage, clearOnAccessLost = false } = {}) {
  const key = path + JSON.stringify(params || {});
  const config = useRef(null);
  const [runner] = useState(createDashboardRequest);
  const [state, setState] = useState(null);

  useLayoutEffect(() => {
    config.current = { enabled, key, path, params, errorMessage, clearOnAccessLost };
  });

  useLayoutEffect(() => runner.cancel, [runner, key, enabled]);

  const refresh = useCallback(async () => {
    const request = config.current;
    if (!request?.enabled) return null;
    setState((current) => ({
      key: request.key,
      data: current?.key === request.key ? current.data : null,
      loading: true,
      error: "",
      status: current?.key === request.key ? current.status : null,
      loadedAt: current?.key === request.key ? current.loadedAt : null,
    }));

    return runner.run(
      async (signal) => (await api.get(request.path, { params: request.params, signal })).data,
      (data) => setState({ key: request.key, data, loading: false, error: "", loadedAt: new Date().toISOString(), status: null }),
      (error) => setState((current) => ({
        ...current,
        data: request.clearOnAccessLost && [401, 403, 404].includes(error.response?.status) ? null : current.data,
        status: error.response?.status || null,
        loadedAt: request.clearOnAccessLost && [401, 403, 404].includes(error.response?.status) ? null : current.loadedAt,
        loading: false, error: apiError(error, request.errorMessage),
      })),
    );
  }, [runner]);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, key, refresh]);

  const current = state?.key === key ? state : null;
  return { data: current?.data, loading: current?.loading ?? enabled, error: current?.error, status: current?.status, loadedAt: current?.loadedAt, refresh };
}

export function useDashboardAutoRefresh(enabled, seconds, refresh) {
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = window.setInterval(refresh, Math.max(30, Number(seconds) || 120) * 1000);
    return () => window.clearInterval(timer);
  }, [enabled, seconds, refresh]);
}

export function useDashboardSearch(resetPage) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const next = search.trim();
    if (next === query) return undefined;
    const timer = window.setTimeout(() => {
      resetPage(1);
      setQuery(next);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, resetPage, search]);
  return { search, setSearch, query };
}

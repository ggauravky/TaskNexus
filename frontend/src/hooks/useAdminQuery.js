import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { adminPageNumber } from "../utils/adminOperations";

export function useAdminQuery() {
  const [params, setParams] = useSearchParams();
  const change = useCallback((values, options = {}) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(values)) {
        if (value === "" || value == null || (key === "page" && value === 1)) next.delete(key);
        else next.set(key, value);
      }
      return next;
    }, options);
  }, [setParams]);
  const select = (name, options, fallback = "") => {
    const value = params.get(name);
    return value && Object.hasOwn(options, value) ? value : fallback;
  };
  return { params, change, select, page: adminPageNumber(params.get("page")) };
}

import { useRef, useState } from "react";
import api from "../../services/api";

export function usePublicSubmission(endpoint, fallback) {
  const active = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(payload) {
    if (active.current) return null;
    active.current = true;
    setPending(true);
    setError("");
    try {
      const { data } = await api.post(endpoint, payload);
      if (data?.success !== true) throw new Error("Unexpected form response");
      return data;
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || fallback);
      return null;
    } finally {
      active.current = false;
      setPending(false);
    }
  }

  return { submit, pending, error };
}

export function PublicField({ label, children, name, ...props }) {
  return (
    <label className="public-field">
      <span>{label}</span>
      {children || <input className="input" name={name} {...props} />}
    </label>
  );
}

export function PublicFormError({ error }) {
  return <p className="public-form-error" role="alert">{error}</p>;
}

export function EmailReceipt({ result, label }) {
  if (!result) return null;
  return <p>{label} {result.status === "sent" ? "was sent." : "could not be sent."}</p>;
}

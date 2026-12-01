import { useEffect, useRef, useState } from "react";

export function useAuthForm({ readValues, validate, submit, fallback }) {
  const lock = useRef(false);
  const formRef = useRef(null);
  const errorRef = useRef(null);
  const focusTarget = useRef(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    const target = focusTarget.current;
    if (!target || busy) return;
    focusTarget.current = null;
    if (target === true) errorRef.current?.focus();
    else formRef.current?.elements.namedItem(target)?.focus();
  }, [busy, errors, message]);

  function clearField(event) {
    const name = event.target.name;
    setErrors((current) => {
      if (!current[name] && !(name === "password" && current.confirmPassword)) return current;
      const next = { ...current };
      delete next[name];
      if (name === "password") delete next.confirmPassword;
      return next;
    });
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (lock.current) return;
    const values = readValues(new FormData(event.currentTarget));
    const nextErrors = validate(values);
    focusTarget.current = Object.keys(nextErrors)[0];
    setErrors(nextErrors);
    setMessage("");
    if (focusTarget.current) return;

    lock.current = true;
    setBusy(true);
    try {
      const failure = await submit(values);
      if (failure) {
        focusTarget.current = true;
        setMessage(failure);
      }
    } catch {
      focusTarget.current = true;
      setMessage(fallback);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, errors, message, formRef, errorRef, clearField, handleSubmit };
}

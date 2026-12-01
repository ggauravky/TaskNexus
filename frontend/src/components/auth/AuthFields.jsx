import { useId, useState } from "react";
import { ArrowRight, Check, Circle, Eye, EyeOff, Loader2 } from "lucide-react";
import { passwordRequirements } from "./authFormData";

function Field({ label, error, description, children }) {
  const id = useId();
  const describedBy = [description, error && id + "-error"].filter(Boolean).join(" ");
  return (
    <div className="nexus-auth-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined })}
      {error && <p id={id + "-error"} className="nexus-auth-field-error">{error}</p>}
    </div>
  );
}

export function AuthField({ label, error, ...input }) {
  return (
    <Field label={label} error={error}>
      {(attributes) => <input {...input} {...attributes} />}
    </Field>
  );
}

export function PasswordInput({ label, error, description, ...input }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field label={label} error={error} description={description}>
      {(attributes) => (
        <div className="nexus-auth-password">
          <input {...input} {...attributes} type={visible ? "text" : "password"} spellCheck={false} autoCapitalize="none" required />
          <button type="button" aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()} aria-controls={attributes.id} onClick={() => setVisible(!visible)}>
            <Icon size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </Field>
  );
}

export function PasswordRequirements({ id, password }) {
  return (
    <ul id={id} className="nexus-auth-requirements" aria-label="Password requirements">
      {passwordRequirements(password).map(({ label, met }) => {
        const Icon = met ? Check : Circle;
        return <li key={label} data-met={met}><Icon size={14} aria-hidden="true" /><span className="sr-only">{met ? "Met. " : "Required. "}</span>{label}</li>;
      })}
    </ul>
  );
}

export function AuthSubmit({ busy, pending, children }) {
  const Icon = busy ? Loader2 : ArrowRight;
  return (
    <button type="submit" className="nexus-button nexus-auth-submit" disabled={busy}>
      <span>{busy ? pending : children}</span><Icon size={17} aria-hidden="true" />
    </button>
  );
}

export function AuthFormError({ errorRef, message }) {
  return <p ref={errorRef} role="alert" tabIndex={message ? -1 : undefined} className="nexus-auth-form-error">{message}</p>;
}

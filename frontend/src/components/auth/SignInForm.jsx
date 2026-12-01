import { AuthField, AuthFormError, AuthSubmit, PasswordInput } from "./AuthFields";
import { validateCredentials } from "./authFormData";
import { useAuthForm } from "./useAuthForm";

export default function SignInForm({ submit, fallback, admin = false }) {
  const { busy, errors, message, formRef, errorRef, clearField, handleSubmit } = useAuthForm({
    readValues: (data) => ({ email: data.get("email"), password: data.get("password") }),
    validate: validateCredentials,
    submit,
    fallback,
  });

  return (
    <>
      <form ref={formRef} onSubmit={handleSubmit} onChange={clearField} noValidate aria-busy={busy}>
        <fieldset disabled={busy} className="nexus-auth-fields">
          <AuthField name="email" type="email" label={admin ? "Admin email" : "Email"} autoComplete="username" autoCapitalize="none" spellCheck={false} required error={errors.email} />
          <PasswordInput name="password" label="Password" autoComplete="current-password" error={errors.password} />
        </fieldset>
        <AuthSubmit busy={busy} pending="Signing in…">{admin ? "Sign in as administrator" : "Sign in"}</AuthSubmit>
      </form>
      <AuthFormError errorRef={errorRef} message={message} />
    </>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import { AuthField, AuthFormError, AuthSubmit, PasswordInput, PasswordRequirements } from "../components/auth/AuthFields";
import RoleSelector from "../components/auth/RoleSelector";
import { registrationPayload, validateRegistration } from "../components/auth/authFormData";
import { useAuthForm } from "../components/auth/useAuthForm";
import { useAuth } from "../context/AuthContext";

const fallback = "Unable to create your account right now. Try again.";

function readRegistration(data) {
  return {
    email: data.get("email"),
    password: data.get("password"),
    confirmPassword: data.get("confirmPassword"),
    role: data.get("role"),
    profile: {
      firstName: data.get("profile.firstName"),
      lastName: data.get("profile.lastName"),
      phone: data.get("profile.phone"),
    },
  };
}

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const match = confirmation ? (password === confirmation ? "Passwords match." : "Passwords do not match yet.") : "";
  const { busy, errors, message, formRef, errorRef, clearField, handleSubmit } = useAuthForm({
    readValues: readRegistration,
    validate: validateRegistration,
    async submit(formData) {
      const result = await register(registrationPayload(formData));
      if (!result.success) return result.error || fallback;
      navigate(formData.role === "client" ? "/client/dashboard" : "/profile/onboarding");
    },
    fallback,
  });

  return (
    <AuthLayout variant="register" title="Create your account." description="Choose how you’ll use TaskNexus, then set up your sign-in details." alternate={<>Already have an account? <Link to="/login">Sign in</Link></>}>
      <form ref={formRef} onSubmit={handleSubmit} onChange={clearField} noValidate aria-busy={busy}>
        <fieldset disabled={busy} className="nexus-auth-fields">
          <RoleSelector />
          <div className="nexus-auth-pair nexus-auth-names">
            <AuthField name="profile.firstName" label="First name" autoComplete="given-name" required error={errors["profile.firstName"]} />
            <AuthField name="profile.lastName" label="Last name" autoComplete="family-name" required error={errors["profile.lastName"]} />
          </div>
          <div className="nexus-auth-pair">
            <AuthField name="email" label="Email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required error={errors.email} />
            <AuthField name="profile.phone" label="Phone (optional)" type="tel" autoComplete="tel" />
          </div>
          <div className="nexus-auth-pair">
            <PasswordInput name="password" label="Password" autoComplete="new-password" description="password-requirements" error={errors.password} onInput={(event) => setPassword(event.target.value)} />
            <PasswordInput name="confirmPassword" label="Confirm password" autoComplete="new-password" description="password-match" error={errors.confirmPassword} onInput={(event) => setConfirmation(event.target.value)} />
          </div>
          <PasswordRequirements id="password-requirements" password={password} />
          <p id="password-match" className="nexus-auth-match" aria-live="polite">{errors.confirmPassword ? "" : match}</p>
        </fieldset>
        <AuthSubmit busy={busy} pending="Creating account…">Create account</AuthSubmit>
      </form>
      <AuthFormError errorRef={errorRef} message={message} />
    </AuthLayout>
  );
}

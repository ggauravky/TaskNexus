export function passwordRequirements(password) {
  return [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "Uppercase letter", met: /[A-Z]/.test(password) },
    { label: "Lowercase letter", met: /[a-z]/.test(password) },
    { label: "Number", met: /[0-9]/.test(password) },
  ];
}

export function validateCredentials({ email, password }) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = email.trim() ? "Enter a valid email address." : "Enter your email address.";
  }
  if (!password) errors.password = "Enter your password.";
  return errors;
}

export function validateRegistration(values) {
  const errors = {};
  for (const [name, label] of [["firstName", "First name"], ["lastName", "Last name"]]) {
    const length = values.profile[name].trim().length;
    if (length < 2 || length > 50) errors["profile." + name] = label + " must be between 2 and 50 characters.";
  }
  Object.assign(errors, validateCredentials(values));
  if (values.password && passwordRequirements(values.password).some(({ met }) => !met)) {
    errors.password = "Meet all four password requirements.";
  }
  if (!values.confirmPassword) errors.confirmPassword = "Confirm your password.";
  else if (values.password !== values.confirmPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export function credentialsPayload({ email, password }) {
  return { email: email.trim().toLowerCase(), password };
}

export function registrationPayload(values) {
  const { firstName, lastName, phone } = values.profile;
  return {
    ...credentialsPayload(values),
    role: values.role,
    profile: {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
    },
  };
}

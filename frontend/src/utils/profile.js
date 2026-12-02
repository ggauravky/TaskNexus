export const PROFILE_INPUT_FIELDS = [
  "username", "headline", "bio", "avatarUrl", "location", "timezone",
  "availability", "collaborationCommitment", "githubUrl", "linkedinUrl",
  "portfolioUrl", "interests", "preferredRoles", "visibility",
  "onboardingCompleted", "discoverable",
];

export const toEditableProfile = (bundle) => ({
  ...Object.fromEntries(
    PROFILE_INPUT_FIELDS
      .filter((field) => bundle.profile[field] !== undefined)
      .map((field) => [field, bundle.profile[field]]),
  ),
  firstName: bundle.account.firstName,
  lastName: bundle.account.lastName,
});

export const USERNAME = /^[a-z][a-z0-9_-]{2,29}$/;

export const canListProfile = ({ visibility, availability }) => (
  visibility === "public" && (availability === "open" || availability === "limited")
);

export const changeProfileField = (form, name, value) => {
  const next = { ...form, [name]: value };
  return canListProfile(next) ? next : { ...next, discoverable: false };
};

export const skillsPayload = (skills) => ({
  skills: skills.map(({ id, proficiency, isPrimary }) => ({ skillId: id, proficiency, isPrimary })),
});

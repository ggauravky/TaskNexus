import assert from "node:assert/strict";
import test from "node:test";
import { validateCredentials, validateRegistration, registrationPayload } from "../src/components/auth/authFormData.js";

const valid = {
  email: " Example@EXAMPLE.COM ", password: "Example8", confirmPassword: "Example8", role: "freelancer",
  profile: { firstName: " Ada ", lastName: " Lovelace ", phone: " " },
};

test("sign in reports invalid email and missing password before an API request", () => {
  assert.deepEqual(Object.keys(validateCredentials({ email: "bad-address", password: "" })), ["email", "password"]);
  assert.deepEqual(validateCredentials(valid), {});
});

test("registration keeps the existing password rules and rejects mismatched passwords", () => {
  assert.deepEqual(validateRegistration(valid), {});
  assert.deepEqual(Object.keys(validateRegistration({ ...valid, password: "longlowercase", confirmPassword: "different" })), ["password", "confirmPassword"]);
});

test("registration sends normalized profile data and never sends confirmation", () => {
  assert.deepEqual(registrationPayload(valid), {
    email: "example@example.com", password: "Example8", role: "freelancer",
    profile: { firstName: "Ada", lastName: "Lovelace" },
  });
  const data = { ...valid, role: "client", profile: { ...valid.profile, phone: " +12025550123 " } };
  assert.equal(registrationPayload(data).profile.phone, "+12025550123");
  assert.equal(registrationPayload(data).role, "client");
});


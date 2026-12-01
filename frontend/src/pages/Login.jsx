import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import SignInForm from "../components/auth/SignInForm";
import { credentialsPayload } from "../components/auth/authFormData";
import { useAuth } from "../context/AuthContext";

const ROLE_ROUTES = {
  client: "/client/dashboard",
  freelancer: "/freelancer/dashboard",
  admin: "/admin/dashboard",
};

const fallback = "Unable to sign in right now. Try again.";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  async function submit(values) {
    const result = await login(credentialsPayload(values));
    if (!result.success) return result.error || fallback;
    navigate(ROLE_ROUTES[result.user.role] || "/");
  }

  return (
    <AuthLayout title="Welcome back." description="Sign in to pick up where you left off." alternate={<>New to TaskNexus? <Link to="/register">Create an account</Link></>}>
      <SignInForm submit={submit} fallback={fallback} />
    </AuthLayout>
  );
}

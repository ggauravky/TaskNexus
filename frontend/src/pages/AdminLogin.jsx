import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import SignInForm from "../components/auth/SignInForm";
import { credentialsPayload } from "../components/auth/authFormData";
import { useAuth } from "../context/AuthContext";

const fallback = "Unable to sign in right now. Try again.";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();

  async function submit(values) {
    const result = await login(credentialsPayload(values));
    if (!result.success) return result.error || fallback;
    if (result.user.role !== "admin") {
      await logout({ silent: true });
      return "This sign-in is restricted to administrator accounts.";
    }
    navigate("/admin/dashboard");
  }

  return (
    <AuthLayout variant="admin" title="Administrator sign-in" description="Access is restricted to existing TaskNexus administrators." alternate={<Link to="/login">Go to user sign-in</Link>}>
      <SignInForm admin submit={submit} fallback={fallback} />
    </AuthLayout>
  );
}

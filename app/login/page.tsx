import LoginForm from "./login-form";
import AuthShell from "@/src/components/AuthShell";

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
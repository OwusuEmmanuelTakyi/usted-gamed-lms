import SignupForm from "./signup-form";
import AuthShell from "@/src/components/AuthShell";

export default function SignupPage() {
  return (
    <AuthShell>
      <SignupForm />
    </AuthShell>
  );
}
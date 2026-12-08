import LoginForm from "./login-form";

// Center the sign-in form on the page.
export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <LoginForm />
    </main>
  );
}
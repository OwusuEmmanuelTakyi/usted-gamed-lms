import SignupForm from "./signup-form";

// Center the account creation form on the page.
export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <SignupForm />
    </main>
  );
}
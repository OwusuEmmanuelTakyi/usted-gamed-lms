import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold">USTED Gamified LMS</h1>
      <p className="text-lg text-gray-600">Learn. Level up. Succeed.</p>
      <nav className="flex gap-4">
        <Link href="/login" className="font-medium text-blue-700 underline">
          Log in
        </Link>
        <Link href="/signup" className="font-medium text-blue-700 underline">
          Sign up
        </Link>
      </nav>
    </main>
  );
}
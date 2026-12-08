import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Learn Practical Skills",
  description:
    "Explore practical skills courses, follow clear lessons, practise with quizzes and track your progress with the USTED Learning Hub.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "USTED Learning Hub",
    title: "Learn Practical Skills",
    description:
      "Explore practical skills courses, follow clear lessons, practise with quizzes and track your progress with the USTED Learning Hub.",
    images: [
      {
        url: "/usted-logo.png",
        width: 764,
        height: 299,
        alt: "Akenten Appiah-Menka University of Skills Training and Entrepreneurial Development",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Learn Practical Skills",
    description:
      "Explore practical skills courses, follow clear lessons, practise with quizzes and track your progress with the USTED Learning Hub.",
    images: ["/usted-logo.png"],
  },
};

const learningSteps = [
  {
    number: "01",
    title: "Learn with purpose",
    description: "Follow clear lessons, one manageable step at a time.",
  },
  {
    number: "02",
    title: "Practice what you know",
    description: "Use quick quizzes to check your understanding as you go.",
  },
  {
    number: "03",
    title: "See your progress",
    description: "Celebrate completed lessons, XP, streaks and badges.",
  },
];

const learningBenefits = [
  {
    number: "01",
    title: "Skills-first learning",
    description:
      "Explore structured courses designed to make learning feel clear and achievable.",
  },
  {
    number: "02",
    title: "Practice as you go",
    description:
      "Short quizzes help you check what you understand and revisit what needs more time.",
  },
  {
    number: "03",
    title: "Progress you can see",
    description:
      "Track lessons, build a learning streak and earn badges as you move forward.",
  },
];

export default function Home() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-white px-4 py-3 font-semibold text-usted-burgundy focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label="USTED home"
            className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-burgundy"
          >
            <Image
              src="/usted-logo.png"
              alt="Akenten Appiah-Menka University of Skills Training and Entrepreneurial Development"
              width={764}
              height={299}
              preload
              className="h-auto w-36 sm:w-48"
            />
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-7 md:flex"
          >
            <a
              href="#learning"
              className="rounded-sm text-sm font-medium text-stone-700 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-burgundy"
            >
              Learning
            </a>
            <a
              href="#how-it-works"
              className="rounded-sm text-sm font-medium text-stone-700 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-burgundy"
            >
              How it works
            </a>
            <a
              href="#about"
              className="rounded-sm text-sm font-medium text-stone-700 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-burgundy"
            >
              About USTED
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-usted-burgundy hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy motion-safe:transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-usted-burgundy px-3 text-sm font-semibold text-white hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy motion-safe:transition-colors sm:px-4"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="relative isolate overflow-hidden bg-usted-burgundy text-white">
          <div
            aria-hidden="true"
            className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-usted-gold/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-black/15 blur-3xl"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-usted-gold">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-usted-gold"
                />
                USTED learning hub
              </p>
              <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Learn practical skills.
                <span className="mt-1 block text-usted-gold">
                  Build your future.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-white/85 sm:text-xl">
                Explore lessons, practise what you learn and follow your
                progress in one welcoming digital learning space.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/signup"
                  className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-usted-gold px-6 py-4 text-center font-bold text-usted-burgundy hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition-colors"
                >
                  Start learning
                  <span aria-hidden="true" className="text-xl">
                    →
                  </span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-14 items-center justify-center rounded-xl border border-white/50 px-6 py-4 text-center font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-gold motion-safe:transition-colors"
                >
                  I already have an account
                </Link>
              </div>

              <p className="mt-6 text-sm font-medium text-white/75">
                Skills training <span className="px-2 text-usted-gold">•</span>
                Entrepreneurship <span className="px-2 text-usted-gold">•</span>
                Lifelong growth
              </p>
            </div>

            <aside
              aria-label="A preview of the learning journey"
              className="relative mx-auto w-full max-w-xl"
            >
              <div
                aria-hidden="true"
                className="absolute -right-4 -top-4 h-24 w-24 rounded-full border-[14px] border-usted-gold/50 sm:-right-6 sm:-top-6 sm:h-32 sm:w-32"
              />
              <div className="relative rounded-3xl border border-white/15 bg-white/10 p-3 shadow-2xl backdrop-blur-sm sm:p-5">
                <div className="rounded-2xl bg-usted-cream p-5 text-usted-charcoal sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-usted-burgundy">
                        Your learning journey
                      </p>
                      <h2 className="mt-2 text-2xl font-bold text-usted-charcoal">
                        A little progress adds up.
                      </h2>
                    </div>
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-usted-gold text-2xl font-black text-usted-burgundy"
                    >
                      U
                    </span>
                  </div>

                  <ol className="mt-6 space-y-3">
                    {learningSteps.map((step) => (
                      <li
                        key={step.number}
                        className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-usted-burgundy text-sm font-bold text-usted-gold">
                          {step.number}
                        </span>
                        <span>
                          <span className="block font-bold text-usted-charcoal">
                            {step.title}
                          </span>
                          <span className="mt-1 block text-sm leading-5 text-stone-600">
                            {step.description}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <section className="bg-usted-gold text-usted-charcoal">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
            <p className="font-bold">
              Akenten Appiah-Menka University of Skills Training and
              Entrepreneurial Development
            </p>
            <p className="text-sm font-medium">
              Practical learning. Purposeful progress.
            </p>
          </div>
        </section>

        <section
          id="learning"
          className="scroll-mt-8 bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
                Made for meaningful progress
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-usted-charcoal sm:text-4xl">
                Learning that keeps you moving
              </h2>
              <p className="mt-4 text-lg leading-7 text-stone-600">
                A clear path helps you focus on the next step—not figure out
                where to begin.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {learningBenefits.map((benefit) => (
                <article
                  key={benefit.number}
                  className="rounded-2xl border border-stone-200 bg-usted-cream p-6 sm:p-7"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-usted-burgundy text-sm font-extrabold text-usted-gold">
                    {benefit.number}
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-usted-charcoal">
                    {benefit.title}
                  </h3>
                  <p className="mt-3 leading-7 text-stone-600">
                    {benefit.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="scroll-mt-8 bg-usted-cream px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
                Getting started is simple
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-usted-charcoal sm:text-4xl">
                One step at a time.
                <span className="block text-usted-burgundy">
                  Your pace, your progress.
                </span>
              </h2>
              <p className="mt-4 leading-7 text-stone-600">
                Sign in to continue learning, or create an account to begin
                exploring your courses.
              </p>
            </div>

            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                ["1", "Choose a course", "Find a subject that interests you."],
                ["2", "Learn and practise", "Work through lessons and quizzes."],
                ["3", "Track your growth", "See progress and celebrate wins."],
              ].map(([number, title, description]) => (
                <li
                  key={number}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <span className="text-sm font-extrabold text-usted-burgundy">
                    STEP {number}
                  </span>
                  <h3 className="mt-3 font-bold text-usted-charcoal">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="about"
          className="scroll-mt-8 bg-usted-charcoal px-4 py-14 text-white sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-[0.6fr_1.4fr] md:items-start">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-gold">
              About USTED
            </p>
            <div>
              <h2 className="max-w-3xl text-2xl font-bold leading-snug sm:text-3xl">
                Skills training and entrepreneurial development, supported by
                learning that fits into your day.
              </h2>
              <p className="mt-4 max-w-2xl leading-7 text-white/75">
                This digital learning space brings your courses, lessons,
                practice and progress together—so your next step is easy to
                find.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-5xl rounded-3xl bg-usted-burgundy px-6 py-10 text-center text-white sm:px-10 sm:py-14">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-gold">
              Your next step starts here
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Ready to begin?
            </h2>
            <p className="mx-auto mt-4 max-w-xl leading-7 text-white/85">
              Sign in to pick up where you left off, or create an account and
              start your learning journey.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-usted-gold px-6 py-3 font-bold text-usted-burgundy hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition-colors"
              >
                Create an account
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/50 px-6 py-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-gold motion-safe:transition-colors"
              >
                Log in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative isolate overflow-hidden bg-usted-charcoal text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-usted-burgundy via-usted-gold to-usted-burgundy"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-40 -right-32 h-80 w-80 rounded-full bg-usted-burgundy/30 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.9fr]">
            <div>
              <Link
                href="/"
                aria-label="USTED Learning Hub home"
                className="group inline-flex rounded-xl bg-white p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-gold"
              >
                <Image
                  src="/usted-logo.png"
                  alt=""
                  width={764}
                  height={299}
                  className="h-auto w-40 rounded-lg motion-safe:transition-transform motion-safe:group-hover:scale-[1.02]"
                />
              </Link>
              <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
                A welcoming digital space to build practical skills, practise
                what you learn and celebrate your progress.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-usted-gold">
                Explore
              </h2>
              <nav
                aria-label="Footer navigation"
                className="mt-3 flex flex-col items-start"
              >
                {[
                  ["Learning", "#learning"],
                  ["How it works", "#how-it-works"],
                  ["About USTED", "#about"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    className="group inline-flex min-h-11 items-center gap-2 rounded-sm py-2 text-sm font-medium text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-gold motion-safe:transition-colors"
                  >
                    {label}
                    <span
                      aria-hidden="true"
                      className="text-usted-gold motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </a>
                ))}
              </nav>
            </div>

            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-usted-gold">
                Start your journey
              </h2>
              <p className="mt-3 max-w-xs text-sm leading-6 text-white/75">
                Your next step is easy to find. Sign in or create an account to
                get started.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-usted-gold px-4 py-2 text-sm font-bold text-usted-charcoal hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:transition-all motion-safe:hover:-translate-y-0.5"
                >
                  Create account
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:border-white/70 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-gold motion-safe:transition-colors"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
            <p>USTED Learning Hub</p>
            <p>Practical learning. Purposeful progress.</p>
          </div>
        </div>
      </footer>
    </>
  );
}

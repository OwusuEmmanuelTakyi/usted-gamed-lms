import type { Metadata } from "next";
import { Icon } from "@/src/components/ui/icons";
import { Card, PageHeader } from "@/src/components/ui/ui";
import NewCourseForm from "./new-course-form";

export const metadata: Metadata = { title: "New course" };

const steps = [
  { title: "Name your course", text: "A clear title helps students find it." },
  { title: "Add modules and lessons", text: "Break the topic into small steps." },
  { title: "Add quizzes", text: "Write questions or let AI draft them for you." },
  { title: "Publish", text: "Students can enrol once it's published." },
];

export default function NewCoursePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching studio"
        title="Create a course"
        description="Start with the basics. It stays a private draft until you publish it."
        back={{ href: "/lecturer", label: "My courses" }}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <NewCourseForm />
        <Card as="div" className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-usted-charcoal">
            <Icon name="sparkles" className="h-4 w-4 text-usted-burgundy" />
            How it works
          </h2>
          <ol className="mt-4 space-y-4">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    index === 0
                      ? "bg-usted-burgundy text-white"
                      : "bg-usted-cream text-usted-burgundy"
                  }`}
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-usted-charcoal">
                    {step.title}
                  </span>
                  <span className="block text-sm text-stone-600">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

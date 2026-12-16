import Link from "next/link";
import { CURRICULUM } from "@/data/curriculum";
import { lessonIsAvailable } from "@/engine/problemEngine";

export default function Home() {
  const lessonCount = CURRICULUM.flatMap((c) => c.units.flatMap((u) => u.lessons)).filter((l) => lessonIsAvailable(l.id)).length;
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-14">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Free math worksheets for <span className="text-indigo-600">Ontario</span> classrooms
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-600">
        Build lesson-specific worksheets for Grades 9 to 12 with Mild / Medium / Spicy tiers, optional KTCA tagging, answer keys that are
        checked by a math engine, and export to an editable Word document. No accounts and no AI prompts.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/builder" className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white shadow hover:bg-indigo-700">
          I&apos;m a teacher: build a worksheet
        </Link>
        <Link href="/practice" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-50">
          I&apos;m a student: practise
        </Link>
      </div>

      <section className="mt-14 grid gap-4 sm:grid-cols-3">
        {[
          ["Answer-first generators", "Every question is built backwards from a clean answer, then verified with mathjs before it ships."],
          ["Editable Word export", "Equations become native Word equations, so you can still tweak them after download."],
          ["Built for Ontario", `Organized by course, unit and lesson for ${CURRICULUM.map((c) => c.code).join(", ")}. ${lessonCount} lessons ready today.`],
        ].map(([title, body]) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

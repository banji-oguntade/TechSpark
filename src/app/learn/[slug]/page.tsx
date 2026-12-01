import { redirect } from "next/navigation";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { getLesson, isUnlocked } from "@/content";
import { getStudent } from "@/lib/student-session";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const student = await getStudent();
  if (!student) redirect("/student");

  const lesson = getLesson(slug);
  if (!lesson) redirect("/learn");

  const completed = new Set(
    student.progress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonSlug),
  );
  if (!isUnlocked(lesson.slug, completed)) redirect("/learn");

  const progress = student.progress.find((row) => row.lessonSlug === lesson.slug);
  const initialStep = progress && progress.status !== "COMPLETED" ? progress.stepIndex : 0;

  return <LessonPlayer lesson={lesson} initialStep={initialStep} />;
}

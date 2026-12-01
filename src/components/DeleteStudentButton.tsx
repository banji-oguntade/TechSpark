"use client";

import { deleteStudent } from "@/app/actions/adult";

export function DeleteStudentButton({ studentId }: { studentId: string }) {
  return (
    <form action={deleteStudent}>
      <input type="hidden" name="id" value={studentId} />
      <button
        className="btn btn-ghost text-bad"
        type="submit"
        onClick={(event) => {
          if (!confirm("Delete this student and all of their progress? This cannot be undone.")) {
            event.preventDefault();
          }
        }}
      >
        Delete student
      </button>
    </form>
  );
}

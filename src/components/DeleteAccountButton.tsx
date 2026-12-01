"use client";

import { deleteMyAccount } from "@/app/actions/adult";

export function DeleteAccountButton() {
  return (
    <form action={deleteMyAccount}>
      <button
        className="btn btn-ghost text-bad"
        type="submit"
        onClick={(event) => {
          if (
            !confirm(
              "Delete your account, your classes, and every student in them? This cannot be undone.",
            )
          ) {
            event.preventDefault();
          }
        }}
      >
        Delete my account
      </button>
    </form>
  );
}
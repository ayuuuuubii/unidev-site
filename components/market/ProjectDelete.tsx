"use client";

import { Trash2 } from "lucide-react";
import { deleteProject } from "@/app/(market)/account/projects/actions";

/** Delete button for a studio project, with a confirmation, since it removes every version. */
export function ProjectDelete({ id, title }: { id: string; title: string }) {
  return (
    <form action={deleteProject} onSubmit={(e) => { if (!confirm(`Delete "${title}" and all its versions? This cannot be undone.`)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="mk-btn mk-btn-line" aria-label={`Delete ${title}`} style={{ paddingInline: 12 }}>
        <Trash2 aria-hidden="true" style={{ width: 16, height: 16 }} />
      </button>
    </form>
  );
}

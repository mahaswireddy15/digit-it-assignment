"use client";

import { MAX_FILE_BYTES } from "@/lib/files";

/** File picker that warns about files over the size limit before anything is uploaded. */
export default function FileInput({ types }: { types: Record<string, string> }) {
  const names = Object.keys(types);
  return (
    <>
      <input
        id="file"
        name="file"
        type="file"
        accept={names.map((t) => `.${t}`).join(",")}
        onChange={(event) => {
          const size = event.target.files?.[0]?.size ?? 0;
          event.target.setCustomValidity(size > MAX_FILE_BYTES ? "Files can be up to 4 MB." : "");
          event.target.reportValidity();
        }}
      />
      <small>{names.map((t) => t.toUpperCase()).join(", ")}, up to 4 MB.</small>
    </>
  );
}

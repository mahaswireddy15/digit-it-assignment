export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Allowed upload types, and the content type each one is served with. */
export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export const fileExtension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/** Students may also hand in a project as a ZIP. */
export const PROJECT_FILE_TYPES = { ...FILE_TYPES, zip: "application/zip" };

/** Reads an optional uploaded file and checks its type and size. */
export function readUpload(form: FormData, types: Record<string, string>): { file: File | null; error?: string } {
  const upload = form.get("file");
  if (!(upload instanceof File) || upload.size === 0) return { file: null };
  if (!(fileExtension(upload.name) in types)) {
    const names = Object.keys(types).map((t) => t.toUpperCase());
    return { file: null, error: `Upload a ${names.slice(0, -1).join(", ")} or ${names.at(-1)} file.` };
  }
  if (upload.size > MAX_FILE_BYTES) return { file: null, error: "Files can be up to 4 MB." };
  return { file: upload };
}

/** Sends a stored file to the browser. PDF and text open there; other types download. */
export function fileResponse(name: string, data: Buffer): Response {
  const extension = fileExtension(name);
  const disposition = ["pdf", "txt"].includes(extension) ? "inline" : "attachment";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": (PROJECT_FILE_TYPES as Record<string, string>)[extension] ?? "application/octet-stream",
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

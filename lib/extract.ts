import "server-only";
import { strFromU8, unzipSync } from "fflate";
import { fileExtension } from "./files";

const MAX_CHARS = 50_000;
const MAX_XML_BYTES = 20 * 1024 * 1024;

/** Plain text of one Word or PowerPoint XML part, one line per paragraph. */
function xmlText(xml: string): string {
  const named: Record<string, string> = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
  return xml
    .replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, "") // Word's hidden field codes
    .replace(/<\/(w|a):p>|<(w|a):br\b[^>]*>/g, "\n")
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<[^>]+>/g, "")
    .replace(/&(lt|gt|quot|apos|amp);/g, (_, name) => named[name]);
}

/** DOCX and PPTX files are ZIP archives of XML. Only the parts matching `wanted` are unpacked. */
function officeText(data: Buffer, wanted: RegExp): string {
  const parts = unzipSync(new Uint8Array(data), {
    filter: (part) => wanted.test(part.name) && part.originalSize <= MAX_XML_BYTES,
  });
  const number = (name: string) => Number(name.match(/\d+/)?.[0] ?? 0);
  return Object.keys(parts)
    .sort((a, b) => number(a) - number(b)) // slide2 before slide10
    .map((name) => xmlText(strFromU8(parts[name])))
    .join("\n");
}

/** The text inside a material's file, or "" when there is none (a scan, for example) or it is damaged. */
export async function extractText(fileName: string, data: Buffer): Promise<string> {
  let text = "";
  try {
    const extension = fileExtension(fileName);
    if (extension === "txt") text = data.toString("utf8");
    else if (extension === "docx") text = officeText(data, /^word\/document\.xml$/);
    else if (extension === "pptx") text = officeText(data, /^ppt\/slides\/slide\d+\.xml$/);
    else if (extension === "pdf") {
      const pdf = await import("unpdf");
      text = (await pdf.extractText(new Uint8Array(data), { mergePages: true })).text;
    }
  } catch (error) {
    console.error(`Could not read text from ${fileName}:`, (error as Error).message);
  }
  return text.trim().slice(0, MAX_CHARS);
}

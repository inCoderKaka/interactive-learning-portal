// Why a file you chose can't be opened, in words that say what to do next. Pure module.

/** pdf.js's own messages ("Invalid PDF structure.", "No password given") don't help the person who chose the file. */
export function whyNoPdf(e: unknown): Error {
  const name = (e as { name?: string } | null)?.name ?? "";
  if (name === "PasswordException") return new Error("This PDF is locked with a password. Save a copy without the password and choose that one.", { cause: e });
  if (name === "InvalidPDFException" || name === "FormatError") return new Error("This file can't be read as a PDF: it may be damaged, or not really a PDF. Export it again and choose the new one.", { cause: e });
  return e instanceof Error ? e : new Error(String(e));
}

export const notWord = (e: unknown) => new Error("This file can't be read as a Word document. Only .docx files work: open it in Word or Google Docs and save it as .docx or PDF.", { cause: e });

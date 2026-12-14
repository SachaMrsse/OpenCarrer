/** Language guessed from the file name ("cv-fr.pdf", "resume_en_2027.pdf"...). */
export function resumeLanguage(fileName: string): "fr" | "en" | null {
  const m = fileName.toLowerCase().match(/(?:^|[-_ .])(fr|en)(?=[-_ .]|$)/);
  return (m?.[1] as "fr" | "en") ?? null;
}

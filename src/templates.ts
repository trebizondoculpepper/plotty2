import type { Template } from "./model/template.ts";

interface TemplateFile {
  readonly template: Template;
}

/**
 * Every template, found by its file, so that a new one changes no other file.
 * Those named `trial-…` are made up for the tests, and are only in a trial build.
 */
export const TEMPLATES: readonly Template[] = Object.values(
  import.meta.env.MODE === "trial"
    ? import.meta.glob<TemplateFile>("./templates/*.template.ts", { eager: true })
    : import.meta.glob<TemplateFile>(
        ["./templates/*.template.ts", "!./templates/trial-*.template.ts"],
        { eager: true },
      ),
).map(({ template }) => template);

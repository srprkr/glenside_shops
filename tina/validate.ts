import type { Collection, TinaField } from 'tinacms';
import type { z } from 'astro/zod';

// Stops a save the build would reject, using the build's own schemas
// (src/content.schema.ts). Tina's `required` can't do this: it only checks
// fields on screen, never a panel that wasn't opened. And a check on the panel
// itself would stop it from opening.

type Fields = TinaField[];
type Issue = z.core.$ZodIssue;

/** The form's values without the nulls Tina uses for empty fields. */
function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((v) => v != null).map(withoutNulls);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v != null)
      .map(([k, v]) => [k, withoutNulls(v)]),
  );
}

/** A problem's place in the form, in the editor's words: "Facts › 2 › Label". */
function place(fields: Fields, path: PropertyKey[]): string {
  let current = fields;
  return path
    .map((key) => {
      if (typeof key === 'number') return String(key + 1);
      const field = current.find((f) => f.name === key);
      current = field?.type === 'object' ? ((field as { fields?: Fields }).fields ?? []) : [];
      return field?.label || String(key);
    })
    .join(' › ');
}

function describe(issue: Issue): string {
  const unit = issue.code !== 'custom' && 'origin' in issue && issue.origin === 'string';
  const count = (n: number | bigint) => (unit ? `${n} characters` : `${n}`);
  switch (issue.code) {
    case 'too_big':
      return `${count(issue.maximum)} at most`;
    case 'too_small':
      return `${issue.exact ? 'exactly' : 'at least'} ${count(issue.minimum)}`;
    case 'invalid_format':
      return 'not in the right format';
    case 'invalid_value':
      return 'pick one of the options';
    case 'custom':
      return issue.message;
    default:
      return 'required';
  }
}

/** What's wrong with a document, one line each; empty if it's fine to save. */
export function problems(fields: Fields, schema: z.ZodType, values: unknown): string[] {
  const result = schema.safeParse(withoutNulls(values));
  if (result.success) return [];
  return result.error.issues.map((issue) => {
    const where = place(fields, issue.path);
    return where ? `${where}: ${describe(issue)}` : describe(issue);
  });
}

type FinalForm = {
  getState(): { values: object; initialValues: object };
  reset(values: object): void;
  batch(fn: () => void): void;
  change(name: string, value: never): void;
};

/**
 * Once a save fails, Tina won't open any panel until the next save, so the
 * editor couldn't reach the field they were just told to fill in. Forgets the
 * failure and keeps what they typed. Runs after the failed save has finished.
 */
function forgetFailedSave(form: FinalForm) {
  setTimeout(() => {
    const { values, initialValues } = form.getState();
    form.reset(initialValues);
    form.batch(() => {
      for (const [name, value] of Object.entries(values)) form.change(name, value as never);
    });
  });
}

/** The collection, refusing to save a document that doesn't match the schema. */
export function checked(collection: Collection, schema: z.ZodType): Collection {
  return {
    ...collection,
    ui: {
      ...collection.ui,
      beforeSubmit: async (args) => {
        // A collection's own hook, if it adds one, goes first.
        const changed = await collection.ui?.beforeSubmit?.(args);
        const found = problems(collection.fields as Fields, schema, changed || args.values);
        if (found.length === 0) return changed;
        const shown = found.slice(0, 5).join('; ');
        const more = found.length > 5 ? `; and ${found.length - 5} more` : '';
        args.cms.alerts.error(`Not saved yet. ${shown}${more}`);
        forgetFailedSave(args.form.finalForm as unknown as FinalForm);
        throw new Error('Not saved: the document is incomplete');
      },
    },
  };
}

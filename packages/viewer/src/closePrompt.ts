/** Past this, the prompt counts the files instead of naming each one. */
const LIST_LIMIT = 5;

function fileName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

function labelOf(path: string, paths: readonly string[]): string {
  const name = fileName(path);
  const shared = paths.some(
    other => other !== path && fileName(other) === name,
  );
  return shared ? path : name;
}

function joinNames(names: readonly string[]): string {
  const last = names[names.length - 1];
  return `${names.slice(0, -1).join(', ')} and ${last}`;
}

/** The sentence the close dialog shows for these unsaved paths. */
export function closePrompt(paths: readonly string[]): string {
  if (paths.length > LIST_LIMIT) {
    return `${paths.length} files have edits that are not saved.`;
  }
  const names = paths.map(path => labelOf(path, paths));
  if (names.length === 1) {
    return `${names[0]} has edits that are not saved.`;
  }
  return `${joinNames(names)} have edits that are not saved.`;
}

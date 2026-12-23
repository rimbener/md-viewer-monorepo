import { closePrompt } from '../src/closePrompt';

it('names one file', () => {
  expect(closePrompt(['/notes/notes.md'])).toBe(
    'notes.md has edits that are not saved.',
  );
});

it('names each file, and uses the path when two names match', () => {
  expect(closePrompt(['/notes/a.md', '/specs/b.md', '/other/a.md'])).toBe(
    '/notes/a.md, b.md and /other/a.md have edits that are not saved.',
  );
});

it('counts the files once the list is long', () => {
  const paths = ['a', 'b', 'c', 'd', 'e', 'f'].map(name => `/notes/${name}.md`);
  expect(closePrompt(paths)).toBe('6 files have edits that are not saved.');
});

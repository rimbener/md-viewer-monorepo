/**
 * Asking before the window closes.
 */

import { act, fireEvent, screen } from '@testing-library/react';

import {
  clickTarget,
  createFakePlatform,
  press,
  renderViewer,
  settle,
  storeSession,
  type FakePlatform,
} from './fakePlatform';

beforeEach(() => {
  storeSession('/notes', '/notes/notes.md');
});

async function renderApp(): Promise<FakePlatform> {
  const platform = createFakePlatform(
    { '/notes': ['notes.md', 'other.md'] },
    { '/notes/notes.md': '# Notes', '/notes/other.md': '# Other' },
  );
  await renderViewer(platform);
  return platform;
}

function dialog(): HTMLElement | null {
  return document.querySelector('m3e-dialog');
}

function editor(): HTMLTextAreaElement {
  return screen.getByRole('textbox', { name: 'Markdown source' });
}

async function showEditor(): Promise<void> {
  fireEvent.click(screen.getByRole('radio', { name: 'Editor' }));
  await settle();
}

function type(source: string): void {
  fireEvent.change(editor(), { target: { value: source } });
}

async function open(name: string): Promise<void> {
  fireEvent.click(clickTarget(screen.getByRole('treeitem', { name })));
  await settle();
}

function askToClose(platform: FakePlatform): Promise<boolean> {
  let pending: Promise<boolean> = Promise.resolve(true);
  act(() => {
    pending = Promise.resolve(platform.requestClose());
  });
  return pending;
}

it('asks even when every buffer matches its file', async () => {
  const platform = await renderApp();

  const pending = askToClose(platform);
  await settle();

  expect(dialog()).toHaveTextContent('Close the window?');
  await press(screen.getByRole('button', { name: 'Cancel' }));

  await expect(pending).resolves.toBe(false);
  expect(dialog()).not.toBeInTheDocument();
});

it('asks, and Cancel keeps the window and the edits', async () => {
  const platform = await renderApp();
  await showEditor();
  type('# Changed');

  const pending = askToClose(platform);
  await settle();

  expect(dialog()).toHaveTextContent('Close without saving?');
  expect(dialog()).toHaveTextContent('notes.md has edits that are not saved.');
  await press(screen.getByRole('button', { name: 'Cancel' }));

  await expect(pending).resolves.toBe(false);
  expect(dialog()).not.toBeInTheDocument();
  expect(screen.getByText('— edited, not saved')).toBeInTheDocument();
});

it('closes on Close, and a second request waits on the same dialog', async () => {
  const platform = await renderApp();
  await showEditor();
  type('# Changed');

  const first = askToClose(platform);
  const second = askToClose(platform);
  await settle();

  expect(document.querySelectorAll('m3e-dialog')).toHaveLength(1);
  await press(screen.getByRole('button', { name: 'Close' }));

  await expect(first).resolves.toBe(true);
  await expect(second).resolves.toBe(true);
});

it('names every unsaved file', async () => {
  const platform = await renderApp();
  await showEditor();
  type('# Changed');
  await open('other.md');
  type('# Other changed');

  const pending = askToClose(platform);
  await settle();

  expect(dialog()).toHaveTextContent(
    'notes.md and other.md have edits that are not saved.',
  );
  await press(screen.getByRole('button', { name: 'Cancel' }));
  await expect(pending).resolves.toBe(false);
});

it('asks after Save', async () => {
  const platform = await renderApp();
  await showEditor();
  type('# Changed');
  await press(screen.getByRole('button', { name: 'Save' }));

  const pending = askToClose(platform);
  await settle();

  expect(dialog()).toHaveTextContent('Close the window?');
  await press(screen.getByRole('button', { name: 'Close' }));
  await expect(pending).resolves.toBe(true);
});

it('keeps the window on Escape', async () => {
  const platform = await renderApp();
  await showEditor();
  type('# Changed');
  const pending = askToClose(platform);
  await settle();

  fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel' }), {
    key: 'Escape',
  });
  await settle();

  await expect(pending).resolves.toBe(false);
  expect(dialog()).not.toBeInTheDocument();
});

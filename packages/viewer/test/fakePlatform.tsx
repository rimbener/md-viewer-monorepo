/**
 * An in-memory platform for view tests. A folder is a map from a directory
 * path to the names it holds; a name ending in `/` is a directory. Files map
 * from path to contents.
 */

import {
  act,
  fireEvent,
  render,
  type RenderResult,
} from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import type { Mock } from 'vitest';

import { PlatformProvider, type Platform } from '../src/platform';
import { Viewer } from '../src/Viewer';

export type FakeFolders = Record<string, string[]>;
export type FakeFiles = Record<string, string>;

type MockedPlatform = {
  [Key in keyof Platform]-?: NonNullable<Platform[Key]> extends (
    ...args: infer A
  ) => infer R
    ? Mock<(...args: A) => R>
    : Platform[Key];
};

export type FakePlatform = MockedPlatform & {
  /** Says the file at `path` changed, as a watcher would. */
  changeFile(path: string): void;
  /** Hands the app a file from outside, as Finder or a link would. */
  openFromOutside(path: string): void;
  /** Asks to close the window. True when the close goes ahead. */
  requestClose(): boolean | Promise<boolean>;
};

export function createFakePlatform(
  folders: FakeFolders = {},
  files: FakeFiles = {},
): FakePlatform {
  const watchers = new Map<string, Set<() => void>>();
  const openers = new Set<(path: string) => void>();
  let askClose: (() => boolean | Promise<boolean>) | null = null;

  const platform: FakePlatform = {
    canOpenFolders: true,
    askForFolder: vi.fn(async () => null),
    bookmarkFolder: vi.fn(async () => null),
    openFolder: vi.fn(async () => null),
    closeFolder: vi.fn(),
    folderExists: vi.fn(async (path: string) => path in folders),
    readDir: vi.fn(async (path: string) => {
      const names = folders[path];
      if (names === undefined) {
        throw new Error(`ENOENT: ${path}`);
      }
      return names.map(entry => {
        const isDirectory = entry.endsWith('/');
        const name = isDirectory ? entry.slice(0, -1) : entry;
        return {
          name,
          path: `${path}/${name}`,
          isDirectory,
          isFile: !isDirectory,
        };
      });
    }),
    readFile: vi.fn(async (path: string) => {
      const contents = files[path];
      if (contents === undefined) {
        throw new Error(`ENOENT: ${path}`);
      }
      return contents;
    }),
    writeFile: vi.fn(async (path: string, contents: string) => {
      files[path] = contents;
    }),
    createFile: vi.fn(async (path: string, contents: string) => {
      if (path in files) {
        throw new Error('A file with that name already exists.');
      }
      files[path] = contents;
      const slash = path.lastIndexOf('/');
      folders[path.slice(0, slash)]?.push(path.slice(slash + 1));
    }),
    watchFile: vi.fn((path: string, onChange: () => void) => {
      const set = watchers.get(path) ?? new Set();
      set.add(onChange);
      watchers.set(path, set);
      return () => set.delete(onChange);
    }),
    takeOpenedFile: vi.fn(async () => null),
    watchOpenedFile: vi.fn((onOpen: (path: string) => void) => {
      openers.add(onOpen);
      return () => openers.delete(onOpen);
    }),
    forgetOpenedFile: vi.fn(),
    openUrl: undefined as never,
    imageSource: vi.fn(async (pathOrUrl: string) => pathOrUrl),
    openLink: vi.fn(),
    confirmWindowClose: vi.fn((ask: () => boolean | Promise<boolean>) => {
      askClose = ask;
      return () => {
        if (askClose === ask) {
          askClose = null;
        }
      };
    }),
    warnOnLeave: vi.fn(() => () => {}),
    changeFile(path) {
      watchers.get(path)?.forEach(onChange => onChange());
    },
    openFromOutside(path) {
      openers.forEach(onOpen => onOpen(path));
    },
    requestClose() {
      return askClose === null ? true : askClose();
    },
  };
  return platform;
}

/** Lets every queued promise and the effects they trigger run. */
export async function settle(passes = 6): Promise<void> {
  for (let pass = 0; pass < passes; pass += 1) {
    await act(async () => {});
  }
}

/** Renders the viewer on `platform` with every read settled. */
export async function renderViewer(platform: Platform): Promise<RenderResult> {
  let result: RenderResult | undefined;
  await act(async () => {
    // Both apps render in Strict Mode, so the views are tested in it too.
    result = render(
      <StrictMode>
        <Viewer platform={platform} />
      </StrictMode>,
    );
  });
  await settle();
  return result as RenderResult;
}

/** Clicks `element` and lets every read it starts settle. */
export async function press(element: Element): Promise<void> {
  await act(async () => {
    fireEvent.click(clickTarget(element));
  });
  await settle();
}

/**
 * Where a click lands. A tree item listens on its row in the shadow root, so
 * a click goes to its label, which sits in that row.
 */
export function clickTarget(element: Element): Element {
  return element.localName === 'm3e-tree-item'
    ? (element.querySelector(':scope > [slot="label"]') ?? element)
    : element;
}

/** Stores a session to restore: the last folder and, optionally, its file. */
export function storeSession(folder: string, file?: string): void {
  window.localStorage.setItem('mdviewer.lastFolder', folder);
  if (file !== undefined) {
    window.localStorage.setItem('mdviewer.lastFile', file);
  }
}

/** Renders `ui` inside a provider for `platform`, as the viewer would. */
export function renderWithPlatform(
  ui: ReactElement,
  platform: Platform = createFakePlatform(),
): RenderResult {
  return render(<PlatformProvider value={platform}>{ui}</PlatformProvider>);
}

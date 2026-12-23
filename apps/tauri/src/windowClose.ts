import { getCurrentWindow } from '@tauri-apps/api/window';

export function confirmWindowClose(
  ask: () => boolean | Promise<boolean>,
): () => void {
  let stopped = false;
  let unlisten: (() => void) | null = null;
  getCurrentWindow()
    .onCloseRequested(async event => {
      // The host closes when this returns, so a failed ask must not close.
      const allow = await Promise.resolve(ask()).catch(() => false);
      if (!allow) {
        event.preventDefault();
      }
    })
    .then(stop => {
      if (stopped) {
        stop();
      } else {
        unlisten = stop;
      }
    })
    .catch(() => {});
  return () => {
    stopped = true;
    unlisten?.();
  };
}

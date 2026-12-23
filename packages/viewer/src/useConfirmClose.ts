import { useEffect, useRef, useState } from 'react';

import { usePlatform } from './platform';

type PendingClose = {
  files: readonly string[];
  answer: (close: boolean) => void;
};

/** Asks before the window closes. */
export function useConfirmClose(paths: readonly string[]) {
  const platform = usePlatform();
  const pathsRef = useRef(paths);
  pathsRef.current = paths;
  const [pending, setPending] = useState<PendingClose | null>(null);
  const answerRef = useRef<((close: boolean) => void) | null>(null);

  useEffect(() => {
    const confirm = platform.confirmWindowClose;
    if (confirm === undefined) {
      return;
    }
    let waiting: Promise<boolean> | null = null;
    const stop = confirm(() => {
      if (waiting !== null) {
        return waiting;
      }
      const files = pathsRef.current;
      waiting = new Promise<boolean>(resolve => {
        let settled = false;
        const answer = (close: boolean) => {
          if (settled) {
            return;
          }
          settled = true;
          waiting = null;
          answerRef.current = null;
          setPending(null);
          resolve(close);
        };
        answerRef.current = answer;
        setPending({ files: [...files], answer });
      });
      return waiting;
    });
    return () => {
      stop();
      answerRef.current?.(false);
    };
  }, [platform]);

  useEffect(() => {
    const warn = platform.warnOnLeave;
    if (warn === undefined) {
      return;
    }
    return warn(() => true);
  }, [platform]);

  return {
    files: pending?.files ?? null,
    stay: () => pending?.answer(false),
    close: () => pending?.answer(true),
  };
}

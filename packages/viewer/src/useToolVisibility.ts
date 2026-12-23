import { useCallback } from 'react';

import {
  loadFindVisible,
  loadToolbarVisible,
  saveFindVisible,
  saveToolbarVisible,
} from './preferences';
import { useShortcut } from './shortcuts';
import { useStoredPreference } from './useStoredPreference';

/** Whether the tools row and the find row show; both are kept for the next launch. */
export function useToolVisibility() {
  const [isToolbarVisible, chooseToolbar] = useStoredPreference(
    loadToolbarVisible,
    saveToolbarVisible,
    true,
  );
  const [isFindVisible, chooseFind] = useStoredPreference(
    loadFindVisible,
    saveFindVisible,
    true,
  );

  const toggleToolbar = useCallback(
    () => chooseToolbar(!isToolbarVisible),
    [chooseToolbar, isToolbarVisible],
  );
  const toggleFind = useCallback(
    () => chooseFind(!isFindVisible),
    [chooseFind, isFindVisible],
  );
  const showFind = useCallback(() => chooseFind(true), [chooseFind]);

  const toggleFindSoon = useCallback(() => {
    chooseFind(!isFindVisible);
    return new Promise(resolve => setTimeout(resolve));
  }, [chooseFind, isFindVisible]);

  // The other field keeps the row open, so the shortcut can move the focus.
  const toggleFindUnless = useCallback(
    (label: string) => () => {
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        active.getAttribute('aria-label') === label
      ) {
        return;
      }
      return toggleFindSoon();
    },
    [toggleFindSoon],
  );

  // The field handler must run after the row has shown or hidden.
  useShortcut('f', toggleFindUnless('Replace with'), {
    withShift: true,
    first: true,
  });
  useShortcut('r', toggleFindUnless('Find in document'), { first: true });

  return {
    isToolbarVisible,
    isFindVisible,
    toggleToolbar,
    toggleFind,
    showFind,
  };
}

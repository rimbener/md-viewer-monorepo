import { useEffect, useState, type CSSProperties } from 'react';

import { closePrompt } from '../closePrompt';
import { M3eButton, M3eDialog } from '../m3e';

type ConfirmCloseDialogProps = {
  files: readonly string[];
  onStay: () => void;
  onClose: () => void;
};

/** Asks whether to close the window. */
export function ConfirmCloseDialog({
  files,
  onStay,
  onClose,
}: ConfirmCloseDialogProps) {
  const unsaved = files.length > 0;
  // Read on the first render, before the dialog moves the focus.
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    // The dialog unmounts rather than closes, so the browser gives no focus back.
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [opener]);

  return (
    <M3eDialog
      open
      aria-label={unsaved ? 'Close without saving' : 'Close the window'}
      onClosed={onStay}
      onKeyDown={event => {
        // Escape belongs to the dialog, not to the shortcuts of the page.
        if (event.key === 'Escape') {
          event.stopPropagation();
        }
      }}
    >
      <span slot="header">
        {unsaved ? 'Close without saving?' : 'Close the window?'}
      </span>
      {unsaved ? <p style={styles.message}>{closePrompt(files)}</p> : null}
      <div slot="actions" style={styles.actions}>
        <M3eButton variant="text" autoFocus onClick={onStay}>
          Cancel
        </M3eButton>
        <M3eButton variant="filled" onClick={onClose}>
          Close
        </M3eButton>
      </div>
    </M3eDialog>
  );
}

const styles = {
  message: {
    margin: 0,
    overflowWrap: 'anywhere',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
  },
} as const satisfies Record<string, CSSProperties>;

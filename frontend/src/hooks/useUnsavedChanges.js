import { useEffect } from 'react';

// Number of mounted forms that currently hold unsaved edits.
let dirtyForms = 0;

export function hasUnsavedChanges() {
  return dirtyForms > 0;
}

/**
 * Marks the page as having unsaved changes while `dirty` is true:
 * - the browser asks before closing the tab or reloading, and
 * - BackButton (and form Cancel buttons built on it) ask before leaving.
 */
export default function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    dirtyForms += 1;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      dirtyForms -= 1;
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [dirty]);
}

/** Clears the guard right before an intentional navigation (e.g. after a successful save). */
export function releaseUnsavedChanges() {
  dirtyForms = 0;
}

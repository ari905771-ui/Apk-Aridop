export interface ClipboardGuardParams {
  tagName?: string | null;
  isContentEditable?: boolean;
  allowCopyAttr?: string | null;
  isOwner: boolean;
}

export interface ShortcutGuardParams {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  isOwner: boolean;
}

export function isEditableOrExplicitCopyTarget(
  tagName?: string | null,
  isContentEditable?: boolean,
  allowCopyAttr?: string | null
): boolean {
  if (allowCopyAttr === 'true') return true;
  if (isContentEditable) return true;
  const tag = (tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

export function shouldBlockClipboardEvent(_params: ClipboardGuardParams): boolean {
  // Always allow native long-press Copy, Paste, Cut, and text selection everywhere
  return false;
}

export function shouldBlockInspectShortcut(params: ShortcutGuardParams): boolean {
  if (params.isOwner) return false;
  const key = params.key.toLowerCase();
  const mod = params.ctrlKey || params.metaKey;

  if (key === 'f12') return true;
  if (mod && params.shiftKey && (key === 'i' || key === 'j' || key === 'k')) {
    return true;
  }
  if (mod && (key === 'u' || key === 's')) {
    return true;
  }
  return false;
}

export function installSecurityShield(isOwner: boolean): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  // Native contextmenu, copy, cut, paste, and long-press selection stay enabled everywhere
  const onKeyDown = (event: KeyboardEvent) => {
    if (
      shouldBlockInspectShortcut({
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        isOwner,
      })
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  window.addEventListener('keydown', onKeyDown, true);

  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
  };
}

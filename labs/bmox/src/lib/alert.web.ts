import type { AlertButton, AlertOptions } from 'react-native';

// A real browser dialog: React Native Web's Alert.alert is a no-op.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    if (typeof document === 'undefined') return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.style.cssText = 'width:min(420px,calc(100vw - 48px));box-sizing:border-box;border:1px solid var(--bmox-lineStrong,#7A856F);border-radius:20px;padding:24px;color:var(--bmox-text,#202B22);background:var(--bmox-surface,#FFFDF7);font:16px system-ui;box-shadow:0 24px 80px #0004;max-height:85vh;overflow:auto';
    const heading = document.createElement('h2');
    heading.textContent = title;
    heading.style.cssText = 'font-size:20px;margin:0 0 12px';
    const headingId = `bmox-dialog-${Math.random().toString(36).slice(2)}`;
    heading.id = headingId;
    dialog.setAttribute('aria-labelledby', headingId);
    dialog.append(heading);
    if (message) {
      const copy = document.createElement('p');
      copy.textContent = message;
      copy.style.cssText = 'line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere';
      dialog.append(copy);
    }
    let closed = false;
    const close = () => {
      if (closed) return false;
      closed = true;
      dialog.close();
      dialog.remove();
      previousFocus?.focus();
      return true;
    };
    const actions = buttons?.length ? buttons : [{ text: 'OK' }];
    const cancel = actions.find((action) => action.style === 'cancel');
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (options?.cancelable === false) return;
      if (close()) {
        if (cancel) cancel.onPress?.();
        else options?.onDismiss?.();
      }
    });
    actions.forEach((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.text || 'OK';
      button.style.cssText = `display:block;width:100%;min-height:46px;margin-top:10px;border:1px solid var(--bmox-lineStrong,#7A856F);border-radius:12px;background:${action.style === 'destructive' ? 'var(--bmox-dangerSoft,#FBE9E5)' : 'var(--bmox-primarySoft,#E5ECD9)'};color:${action.style === 'destructive' ? 'var(--bmox-danger,#AD3F39)' : 'var(--bmox-accentText,#334B2C)'};font:inherit;cursor:pointer`;
      button.addEventListener('click', () => { if (close()) action.onPress?.(); });
      dialog.append(button);
    });
    document.body.append(dialog);
    dialog.showModal();
    const cancelIndex = actions.findIndex((action) => action.style === 'cancel');
    dialog.querySelectorAll('button')[Math.max(0, cancelIndex)]?.focus();
  },
};

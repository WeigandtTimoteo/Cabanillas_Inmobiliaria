import { createElement, useCallback, useState } from "react";
import { ConfirmDialog } from "./ui";

// Uso: const { ask, dialog } = useConfirm(); ... if (!(await ask({ title, message, ... }))) return; ... y renderizar {dialog}.
export function useConfirm() {
  const [state, setState] = useState(null);
  const ask = useCallback((options) => new Promise((resolve) => setState({ ...options, resolve })), []);
  const close = (ok) => {
    state?.resolve(ok);
    setState(null);
  };
  const dialog = state
    ? createElement(ConfirmDialog, { ...state, onConfirm: () => close(true), onCancel: () => close(false) })
    : null;
  return { ask, dialog };
}

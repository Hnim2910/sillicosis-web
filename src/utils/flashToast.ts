import type { ToastInput } from "@/components/common/Toast";

// A toast that survives one navigation: saved before leaving a page, shown once by the next one (e.g. login).
const KEY = "silicocare.flashToast";

export function setFlashToast(toast: ToastInput) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(toast));
  } catch {
    // Storage blocked: the page still navigates, only the notice is lost.
  }
}

/** Returns the saved toast once and forgets it. */
export function takeFlashToast(): ToastInput | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? (JSON.parse(raw) as ToastInput) : null;
  } catch {
    return null;
  }
}

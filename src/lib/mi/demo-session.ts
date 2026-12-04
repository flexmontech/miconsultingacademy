// This is a presentation-only demo entry, never an authentication credential.
const DEMO_ENTRY_KEY = "mi-demo-entry";

export function acceptsDemoDetails(login: string, password: string): boolean {
  return login.trim().length > 0 && password.trim().length > 0;
}

export function hasDemoEntry(): boolean {
  return typeof window !== "undefined" && window.sessionStorage.getItem(DEMO_ENTRY_KEY) === "entered";
}

export function enterDemo(): void {
  window.sessionStorage.setItem(DEMO_ENTRY_KEY, "entered");
}

export function leaveDemo(): void {
  window.sessionStorage.removeItem(DEMO_ENTRY_KEY);
}
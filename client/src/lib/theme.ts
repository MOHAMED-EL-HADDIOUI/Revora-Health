export type UiTheme = "light" | "dark";

export function normalizeStoredTheme(value: string | null, fallback: UiTheme = "light"): UiTheme {
  return value === "dark" || value === "light" ? value : fallback;
}

export function nextTheme(theme: UiTheme): UiTheme {
  return theme === "light" ? "dark" : "light";
}

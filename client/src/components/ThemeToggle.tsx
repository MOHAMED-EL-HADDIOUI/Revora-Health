import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Activer le thème clair" : "Activer le thème sombre"}
      title={isDark ? "Activer le thème clair" : "Activer le thème sombre"}
      className="grid size-10 place-items-center rounded-lg border border-[#d9e4ec] bg-white text-[#52708c] shadow-sm transition hover:border-[#8baac5] hover:bg-[#f8fbfd] active:scale-[0.97] dark:border-[#3a5069] dark:bg-[#17283c] dark:text-[#d4e7f5] dark:hover:border-[#5a7999] dark:hover:bg-[#213852]"
    >
      {isDark ? <Sun className="size-[17px]" aria-hidden="true" /> : <Moon className="size-[17px]" aria-hidden="true" />}
    </button>
  );
}

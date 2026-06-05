import { flags } from "./client";

export function buildNavbar(userId: string) {
  const darkMode = flags.variation("dark-mode", userId, false);
  const showBetaSearch = flags.variation("beta-search", userId, false);

  return { darkMode, showBetaSearch };
}

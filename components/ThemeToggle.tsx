"use client";

import { useEffect, useState } from "react";
import styles from "./ui.module.css";

/** Switches between light and dark colours, and remembers the choice on this device. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Storage can be blocked. The change still applies for this visit.
    }
  }

  return (
    <button type="button" className={styles.themeToggle} aria-pressed={dark} onClick={toggle}>
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}

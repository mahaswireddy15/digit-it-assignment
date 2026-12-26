"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import styles from "./ui.module.css";

/**
 * Wraps the side menu. On wide screens it is always shown. On phones only the brand and a
 * Menu button show, and the links open when the button is pressed. Moving to another page
 * closes the menu again.
 */
export default function MobileMenu({ brand, children }: { brand: ReactNode; children: ReactNode }) {
  const path = usePathname();
  // Remembers the page the menu was opened on, so navigating away closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;

  return (
    <>
      <div className={styles.menuHead}>
        {brand}
        <button
          type="button"
          className={styles.menuToggle}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpenOn(open ? null : path)}
        >
          {open ? "Close menu" : "Menu"}
        </button>
      </div>
      <div id="site-menu" className={styles.menuBody} data-open={open}>
        {children}
      </div>
    </>
  );
}

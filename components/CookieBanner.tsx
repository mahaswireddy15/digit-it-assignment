"use client";

import { useEffect, useState } from "react";
import styles from "./ui.module.css";

const KEY = "cookie-notice";

/** Tells visitors what cookies the site uses. It only uses the sign-in cookie. */
export default function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== "seen");
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, "seen");
    } catch {
      // If storage is blocked, the notice simply shows again next visit.
    }
    setShow(false);
  }

  return (
    <div className={styles.cookieBar} role="region" aria-label="Cookie notice">
      <p>
        This site uses one cookie, which keeps you signed in. We do not use tracking or advertising cookies.
      </p>
      <button type="button" onClick={dismiss}>
        Got it
      </button>
    </div>
  );
}

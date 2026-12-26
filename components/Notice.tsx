"use client";

import { useSearchParams } from "next/navigation";
import { noticeFor } from "@/lib/notices";
import styles from "./ui.module.css";

/** Shows the message named by ?notice= in the address, if there is one. */
export default function Notice() {
  const notice = noticeFor(useSearchParams().get("notice"));
  if (!notice) return null;
  return (
    <p role={notice.type === "error" ? "alert" : "status"} className={notice.type === "error" ? styles.error : styles.success}>
      {notice.text}
    </p>
  );
}

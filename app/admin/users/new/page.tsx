import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import UserForm from "../UserForm";

export const metadata: Metadata = { title: "Add user", description: "Create a new admin, instructor or student account." };

export default async function NewUserPage() {
  await requireRole("admin");
  return (
    <>
      <Link href="/admin/users" className={styles.back}>All users</Link>
      <div className={styles.pageHead}>
        <h1>Add user</h1>
      </div>
      <UserForm />
    </>
  );
}

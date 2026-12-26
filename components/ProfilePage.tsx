import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { ContactForm, PasswordForm } from "./ProfileForms";
import styles from "./ui.module.css";

/** Profile of the signed-in user. The three roles share it. */
export default async function ProfilePage({ role }: { role: Role }) {
  const user = await requireRole(role);
  const { rows } = await db.query(
    "SELECT id_number, department, semester, phone, about FROM users WHERE id = $1",
    [user.id],
  );
  const p = rows[0];
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const tiles = [
    { label: role === "student" ? "Roll number" : "Staff ID", value: p.id_number },
    { label: "Department", value: p.department },
    ...(role === "student" ? [{ label: "Semester", value: p.semester }] : []),
  ];

  return (
    <>
      <div className={styles.welcome}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">{initials}</span>
          <div>
            <h1>{user.name}</h1>
            <p>
              {ROLE_LABEL[role]}, <a href={`mailto:${user.email}`}>{user.email}</a>
            </p>
            {p.phone && (
              <p>
                Phone: <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>{p.phone}</a>
              </p>
            )}
          </div>
        </div>
        <dl className={`${styles.stats} ${styles.profileTiles}`}>
          {tiles.map((t) => (
            <div key={t.label} className={styles.stat}>
              <dt>{t.label}</dt>
              <dd>{t.value || "Not set"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={styles.blocks}>
        <section>
          <h2>Contact and about</h2>
          <ContactForm phone={p.phone} about={p.about} />
        </section>
        <section>
          <h2>Change password</h2>
          <PasswordForm />
        </section>
      </div>
      {role !== "admin" && (
        <p className={`${styles.muted} ${styles.note}`}>
          To correct your name, email or the details at the top, contact your administrator.
        </p>
      )}
    </>
  );
}

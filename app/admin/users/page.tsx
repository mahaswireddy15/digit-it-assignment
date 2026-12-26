import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, parseId, type SearchParams } from "@/lib/params";
import { isRole, ROLE_LABEL, ROLES, type Role } from "@/lib/roles";

export const metadata: Metadata = { title: "Users", description: "Find, filter and manage admin, instructor and student accounts." };

const PAGE_SIZE = 20;

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin");
  const sp = await searchParams;
  const q = param(sp.q);
  const role = isRole(param(sp.role)) ? param(sp.role) : "";
  const status = ["active", "inactive"].includes(param(sp.status)) ? param(sp.status) : "";
  const page = parseId(param(sp.page)) ?? 1;

  // An empty filter value switches that condition off.
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active,
            CASE u.role
              WHEN 'student' THEN (SELECT count(*) FROM enrollments WHERE student_id = u.id)
              WHEN 'instructor' THEN (SELECT count(*) FROM courses WHERE instructor_id = u.id)
            END::int AS courses,
            (count(*) OVER ())::int AS total
       FROM users u
      WHERE ($1 = '' OR strpos(lower(u.name), lower($1)) > 0 OR strpos(u.email, lower($1)) > 0)
        AND ($2 = '' OR u.role = $2)
        AND ($3 = '' OR u.is_active = ($3 = 'active'))
      ORDER BY u.name, u.id
      LIMIT $4 OFFSET $5`,
    [q, role, status, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );
  const total = rows[0]?.total ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);
  const pageHref = (n: number) =>
    `/admin/users?${new URLSearchParams({ q, role, status, page: String(n) })}`;

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Users</h1>
        <Link href="/admin/users/new" className={styles.primary}>
          Add user
        </Link>
      </div>

      <section>
        <Form action="/admin/users" className={styles.filters} key={`${q}|${role}|${status}`}>
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="role">Role</label>
            <select id="role" name="role" defaultValue={role}>
              <option value="">All roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={status}>
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button type="submit" className={styles.secondary}>
            Apply
          </button>
        </Form>

        {rows.length === 0 ? (
          <p className={styles.empty}>
            No users match these filters. <Link href="/admin/users">Clear filters</Link>
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th className={styles.num}>Courses</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <Link href={`/admin/users/${u.id}`}>{u.name}</Link>
                    </td>
                    <td><a href={`mailto:${u.email}`}>{u.email}</a></td>
                    <td>{ROLE_LABEL[u.role as Role]}</td>
                    <td className={styles.num}>{u.courses ?? "–"}</td>
                    <td className={u.is_active ? undefined : styles.off}>
                      {u.is_active ? "Active" : "Inactive"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <nav className={styles.pager} aria-label="Pages">
            {page > 1 && <Link href={pageHref(page - 1)}>Previous</Link>}
            <span>
              Page {page} of {pages} ({total} users)
            </span>
            {page < pages && <Link href={pageHref(page + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    </>
  );
}

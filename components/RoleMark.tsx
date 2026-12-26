import { GraduationCap, Presentation, ShieldCheck, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/roles";
import styles from "./ui.module.css";

/** Each role's icon and portal name. The colours come from the role's CSS accent. */
export const ROLE_MARK: Record<Role, { icon: LucideIcon; portal: string }> = {
  student: { icon: GraduationCap, portal: "Student portal" },
  instructor: { icon: Presentation, portal: "Teaching portal" },
  admin: { icon: ShieldCheck, portal: "Admin console" },
};

/** A round badge with the role's icon. */
export default function RoleMark({ role, size = 40 }: { role: Role; size?: number }) {
  const Icon = ROLE_MARK[role].icon;
  return (
    <span className={styles.roleMark} style={{ width: size, height: size }} aria-hidden="true">
      <Icon size={Math.round(size * 0.55)} />
    </span>
  );
}

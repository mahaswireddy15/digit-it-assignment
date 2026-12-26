import type { Metadata } from "next";
import ProfilePage from "@/components/ProfilePage";

export const metadata: Metadata = { title: "My profile", description: "Update your profile, phone number and password." };

export default function Page() {
  return <ProfilePage role="instructor" />;
}

import { redirect } from "next/navigation";

/** Compatibility entry for the existing admin settings section. */
export default function AdminSettingsPage() {
    redirect("/admin?section=settings");
}

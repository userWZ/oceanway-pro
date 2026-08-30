import { redirect } from "next/navigation";

/**
 * Compatibility entry for the existing admin route map.
 * The existing VOZEB admin console owns the users section; keeping this as a
 * server redirect avoids creating a second shell or permission boundary.
 */
export default function AdminUsersPage() {
    redirect("/admin?section=users");
}

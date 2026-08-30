import { redirect } from "next/navigation";

/** Compatibility entry for the existing admin orders section. */
export default function AdminOrdersPage() {
    redirect("/admin?section=orders");
}

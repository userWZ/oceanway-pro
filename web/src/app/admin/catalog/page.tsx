import { redirect } from "next/navigation";

/** Compatibility entry for the existing admin products section. */
export default function AdminCatalogPage() {
    redirect("/admin?section=products");
}

import { redirect } from "next/navigation";

/** Compatibility entry for the existing generation operations section. */
export default function AdminOperationsPage() {
    redirect("/admin?section=generationOperations");
}

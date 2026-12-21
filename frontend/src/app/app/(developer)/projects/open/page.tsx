import { redirect } from "next/navigation";

export default function LegacyOpenProjectsPage() {
  redirect("/app/explore");
}

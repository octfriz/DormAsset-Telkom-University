import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "SENIOR_RESIDENT" || user.role === "ADMIN") {
    redirect("/pos-sr");
  }
  redirect("/dashboard");
}

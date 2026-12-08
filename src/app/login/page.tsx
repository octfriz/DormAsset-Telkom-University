import type { Metadata } from "next";
import { fetchDemoUsers, serializeUser } from "@/lib/queries";
import { LoginView } from "@/components/LoginView";

export const metadata: Metadata = {
  title: "Masuk Portal SSO",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const demoUsers = await fetchDemoUsers();

  return <LoginView demoUsers={demoUsers.map(serializeUser)} />;
}

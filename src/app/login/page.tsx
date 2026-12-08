import { prisma } from "@/lib/prisma";
import { LoginView } from "@/components/LoginView";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const demoUsers = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });

  const serialized = demoUsers.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }));

  return <LoginView demoUsers={serialized} />;
}

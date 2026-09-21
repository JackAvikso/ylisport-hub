import Link from "next/link";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
import { logoutAction } from "@/app/login/actions";

export default async function ManagementLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireCurrentUser();
  if (user.mustChangePassword) redirect("/parooli-vahetus");

  return (
    <div className="management-shell">
      <aside className="sidebar">
        <Link className="brand" href="/haldus">
          Spordiarvestus
        </Link>
        <nav aria-label="Põhinavigatsioon">
          <Link href="/haldus">Üritused</Link>
          <Link href="/haldus/osalejad">Osalejad</Link>
          <Link href="/haldus/spordialad">Spordialad</Link>
          <Link href="/haldus/tulemused">Tulemused</Link>
          <Link href="/haldus/aruanded">Aruanded</Link>
          {user.isSystemAdmin ? (
            <Link href="/haldus/kasutajad">Kasutajad</Link>
          ) : null}
        </nav>
        <div className="sidebar-user">
          <span>{user.username}</span>
          <form action={logoutAction}>
            <button type="submit">Logi välja</button>
          </form>
        </div>
      </aside>
      <main className="management-content">{children}</main>
    </div>
  );
}

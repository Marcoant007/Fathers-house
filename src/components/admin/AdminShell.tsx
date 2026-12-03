import { Sidebar, type SidebarPermissions } from "@/components/admin/Sidebar";

export function AdminShell({
  children,
  actorName,
  roleLabel,
  permissions,
  newRegistrations,
}: {
  children: React.ReactNode;
  actorName: string;
  roleLabel: string;
  permissions: SidebarPermissions;
  newRegistrations?: number;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-sand md:flex-row">
      <Sidebar
        actorName={actorName}
        roleLabel={roleLabel}
        permissions={permissions}
        newRegistrations={newRegistrations}
      />
      <main className="min-w-0 flex-1 px-5 py-6 md:px-12 md:py-10">{children}</main>
    </div>
  );
}

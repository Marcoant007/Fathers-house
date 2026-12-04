import { getActor, hasRole, describeRoles, hasPanelAccess, isLeader } from "@/lib/auth-and-audit";
import { isPanelVerified } from "@/lib/panel-gate";
import { countNewRegistrations } from "@/lib/registrations";
import { AdminShell } from "@/components/admin/AdminShell";
import { PanelGateScreen } from "@/components/admin/PanelGateScreen";
import { Toaster } from "@/components/ui/sonner";
import { WaitingForAccess } from "@/components/admin/WaitingForAccess";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();

  if (!(await isPanelVerified(actor.id))) {
    return <PanelGateScreen />;
  }

  const permissions = {
    isAdmin: hasRole(actor, "ADMIN"),
    isEditor: hasRole(actor, "MIDIA"),
    isLeader: isLeader(actor),
    // Sem papel, mas cuida das inscrições de algum evento: só vê Inscrições.
    managesEvents: actor.managedEvents.length > 0,
    hasRoles: actor.roles.length > 0,
  };
  const newRegistrations = await countNewRegistrations(actor);

  return (
    <AdminShell actorName={actor.name} roleLabel={describeRoles(actor)} permissions={permissions} newRegistrations={newRegistrations}>
      {hasPanelAccess(actor) ? children : <WaitingForAccess />}
      <Toaster position="bottom-right" />
    </AdminShell>
  );
}

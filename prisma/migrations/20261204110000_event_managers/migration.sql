-- "Quem cuida das inscrições" de um evento: acesso só às inscrições daquele
-- evento, sem papel de ministério (ex.: organização do Família Run).
CREATE TABLE "event_managers" (
  "event_id" UUID NOT NULL,
  "staff_member_id" UUID NOT NULL,
  "granted_by_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_managers_pkey" PRIMARY KEY ("event_id", "staff_member_id")
);
CREATE INDEX "event_managers_staff_member_id_idx" ON "event_managers"("staff_member_id");
ALTER TABLE "event_managers"
  ADD CONSTRAINT "event_managers_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "event_managers_staff_member_id_fkey" FOREIGN KEY ("staff_member_id") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "event_managers_granted_by_id_fkey" FOREIGN KEY ("granted_by_id") REFERENCES "staff_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

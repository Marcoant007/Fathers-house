-- Cada acompanhante vira uma inscrição própria (nome + WhatsApp), ligada a
-- quem fez a inscrição (group_leader_id). Criança ou quem não tem celular pode
-- usar o WhatsApp de quem inscreveu, então o "um WhatsApp por evento" passa a
-- valer só pra quem inscreve (group_leader_id IS NULL).
ALTER TABLE "event_registrations" ADD COLUMN "group_leader_id" UUID;
ALTER TABLE "event_registrations"
  ADD CONSTRAINT "event_registrations_group_leader_id_fkey"
  FOREIGN KEY ("group_leader_id") REFERENCES "event_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "event_registrations_group_leader_id_idx" ON "event_registrations"("group_leader_id");

DROP INDEX "event_registrations_event_id_phone_key";
-- Índice parcial: o Prisma não descreve isso no schema. Não apague numa
-- migração gerada pelo `migrate dev` (ver comentário em EventRegistration).
CREATE UNIQUE INDEX "event_registrations_leader_phone_key"
  ON "event_registrations"("event_id", "phone") WHERE "group_leader_id" IS NULL;
CREATE INDEX "event_registrations_event_id_phone_idx" ON "event_registrations"("event_id", "phone");

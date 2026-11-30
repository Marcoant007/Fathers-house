-- Ministério com prioridade na escala (FA-38): quem está escalado nele num dia
-- não pode ser escalado em outro ministério no mesmo dia. A Recepção & Staff
-- monta primeiro (decisão da igreja, 2026-11-29).
ALTER TABLE "ministries" ADD COLUMN "roster_priority" BOOLEAN NOT NULL DEFAULT false;

UPDATE "ministries" SET "roster_priority" = true WHERE "slug" = 'recepcao-staff';

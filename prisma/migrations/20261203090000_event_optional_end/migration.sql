-- Término do evento opcional: sem término, ends_at guarda o fim do dia do
-- começo (pra Agenda saber até quando ele é "próximo") e has_end_time = false
-- faz o site mostrar só o começo.
ALTER TABLE "events" ADD COLUMN "has_end_time" BOOLEAN NOT NULL DEFAULT true;

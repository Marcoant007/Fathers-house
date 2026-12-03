-- Nomes de quem vem junto com a pessoa inscrita (partySize - 1 nomes).
-- Dado pessoal: some junto com a inscrição na limpeza de 90 dias (LGPD).
ALTER TABLE "event_registrations" ADD COLUMN "companions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

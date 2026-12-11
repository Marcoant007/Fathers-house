-- Configuração aditiva: mantém as fotos, cores, permissões e demais dados existentes.
ALTER TABLE "site_settings"
  ADD COLUMN "home_appearance" JSONB,
  ADD COLUMN "about_appearance" JSONB;

ALTER TABLE "site_settings"
  ADD CONSTRAINT "home_appearance_object" CHECK ("home_appearance" IS NULL OR jsonb_typeof("home_appearance") = 'object'),
  ADD CONSTRAINT "about_appearance_object" CHECK ("about_appearance" IS NULL OR jsonb_typeof("about_appearance") = 'object');

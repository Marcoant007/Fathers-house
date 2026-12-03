-- Estilo de cores do site (Aparência). "classico" = visual de sempre.
ALTER TABLE "site_settings" ADD COLUMN "color_style" TEXT NOT NULL DEFAULT 'classico';
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_color_style_check"
  CHECK ("color_style" IN ('classico', 'tons', 'vizinhas', 'destaque'));

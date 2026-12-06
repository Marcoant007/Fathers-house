-- Formulário personalizado da inscrição (perguntas extras, estilo Google Forms).
-- events.form_fields: lista de perguntas (JSON validado no app, src/lib/event-form.ts).
-- event_registrations.answers: respostas da pessoa, por id da pergunta.
ALTER TABLE "events" ADD COLUMN "form_fields" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "events" ADD CONSTRAINT "events_form_fields_is_array" CHECK (jsonb_typeof("form_fields") = 'array');

ALTER TABLE "event_registrations" ADD COLUMN "answers" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_answers_is_object" CHECK (jsonb_typeof("answers") = 'object');

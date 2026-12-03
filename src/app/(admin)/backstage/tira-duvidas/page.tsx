import type { Metadata } from "next";
import { Suspense } from "react";
import { EyeOff, MessageCircleQuestion, Pencil, Plus, Sparkles, Star } from "lucide-react";
import { isEditor, getActor } from "@/lib/auth-and-audit";
import { getAssistantKnowledge, getFaqEntries } from "@/lib/queries/assistant";
import { deleteFaq } from "@/lib/actions/faq";
import { Panel } from "@/components/admin/Panel";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatCard, StatStrip } from "@/components/admin/ui/StatCard";
import { HowItWorks } from "@/components/admin/ui/HowItWorks";
import { FaqDialog } from "@/components/admin/FaqDialog";
import { AssistantTester } from "@/components/admin/AssistantTester";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { SaveSuccessDialog } from "@/components/admin/SaveSuccessDialog";

export const metadata: Metadata = { title: "Tira-dúvidas" };

/** Cultos, agenda, endereço, contato, Pix, live e ministérios — respondidos pelo motor sem cadastro. */
const AUTO_TOPICS = 7;

export default async function TiraDuvidasPage() {
  const actor = await getActor();
  if (!isEditor(actor)) {
    return <p className="text-soft">Só mídia/admin gerenciam o tira-dúvidas.</p>;
  }

  const [faqs, knowledge] = await Promise.all([getFaqEntries(), getAssistantKnowledge()]);
  const active = faqs.filter((f) => f.active).length;
  const inactive = faqs.length - active;
  const featured = faqs.filter((f) => f.active && f.isFeatured).length;

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <SaveSuccessDialog messages={{ create: "Pergunta criada!", update: "Pergunta atualizada!" }} />
      </Suspense>

      <PageHeader title="Tira-dúvidas" subtitle="As respostas do botão de ajuda do site">
        <FaqDialog
          trigger={
            <span className="flex items-center gap-2">
              <Plus size={18} strokeWidth={2} aria-hidden="true" /> Nova pergunta
            </span>
          }
          triggerClassName="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-extrabold text-paper"
        />
      </PageHeader>

      <StatStrip>
        <StatCard tone="green" icon={MessageCircleQuestion} value={active} label={active === 1 ? "pergunta ativa" : "perguntas ativas"} hint="com resposta pronta" />
        <StatCard tone="teal" icon={Star} value={featured} label="em destaque" hint="viram botão no bot" />
        <StatCard tone={inactive ? "blue" : "neutral"} icon={EyeOff} value={inactive} label={inactive === 1 ? "desativada" : "desativadas"} />
        <StatCard tone="amber" icon={Sparkles} value={AUTO_TOPICS} label="assuntos automáticos" hint="cultos, agenda, Pix…" />
      </StatStrip>

      <Panel className="flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Testar o bot</h2>
        <AssistantTester knowledge={knowledge} />
      </Panel>

      <Panel className="overflow-x-auto p-0">
        {faqs.length === 0 ? (
          <p className="p-8 text-soft">Nenhuma pergunta cadastrada ainda.</p>
        ) : (
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-xs font-extrabold text-soft uppercase">
                <th className="px-6 py-4">Pergunta</th>
                <th className="hidden px-6 py-4 md:table-cell">Palavras-chave</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {faqs.map((faq) => (
                <tr key={faq.id} className="border-b border-line last:border-0">
                  <td className="px-6 py-4 font-bold">{faq.question}</td>
                  <td className="hidden max-w-xs px-6 py-4 text-sm text-soft md:table-cell">
                    <span className="line-clamp-2">{faq.keywords.join(", ")}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2 text-xs font-extrabold">
                      {faq.active ? (
                        <span className="rounded-full bg-tint-green px-3 py-1 text-tint-green-ink">Ativa</span>
                      ) : (
                        <span className="rounded-full bg-sand px-3 py-1 text-soft">Desativada</span>
                      )}
                      {faq.isFeatured ? <span className="rounded-full bg-tint-teal px-3 py-1 text-tint-teal-ink">Destaque</span> : null}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <FaqDialog
                        faq={faq}
                        trigger={
                          <span className="flex items-center gap-2">
                            <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                            Editar
                            <span className="sr-only"> {faq.question}</span>
                          </span>
                        }
                        triggerClassName="flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm font-extrabold whitespace-nowrap"
                      />
                      <DeleteButton
                        itemId={faq.id}
                        itemTitle={faq.question}
                        itemLabel="item do tira-dúvidas"
                        listHref="/backstage/tira-duvidas"
                        deleteAction={deleteFaq}
                        variant="compact"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <HowItWorks>
        <p>
          O botão de ajuda do site já responde sozinho sobre <b>cultos, agenda, endereço, contato, Pix, live e
          ministérios</b>, com o que está cadastrado no painel. Aqui você cadastra as outras perguntas, com a resposta
          pronta.
        </p>
        <p>
          As <b>palavras-chave</b> são o que a pessoa costuma digitar (ex.: “gfc”, “célula”). Perguntas em{" "}
          <b>destaque</b> aparecem como botões logo que o bot abre. Use “Testar o bot” pra ver qual resposta sai.
        </p>
      </HowItWorks>
    </div>
  );
}

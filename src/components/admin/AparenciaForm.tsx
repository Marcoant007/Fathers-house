"use client";

import { useActionState, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SiteSettings } from "@/generated/prisma/client";
import { FormField, fieldInputClass } from "@/components/admin/FormField";
import { ColorPicker } from "@/components/admin/ColorPicker";
import { ThemePreview } from "@/components/admin/ThemePreview";
import { ImageDrop } from "@/components/admin/ImageDrop";
import { DEFAULT_ABOUT_IMAGE, DEFAULT_HERO_IMAGE } from "@/lib/site-config";
import { DEFAULT_ACCENT, DEFAULT_COLOR_STYLE, isColorStyle, type ColorStyle } from "@/lib/theme";
import { ColorStylePicker } from "@/components/admin/ColorStylePicker";
import { updateSiteSettings, type SiteSettingsActionState } from "@/lib/actions/site-settings";
import { useFormSubmit } from "@/lib/use-form-submit";
import { readHomeAppearance, readAboutAppearance } from "@/lib/page-appearance";
import { HomeEditor } from "@/components/admin/appearance/HomeEditor";
import { AboutEditor } from "@/components/admin/appearance/AboutEditor";
import { PagePreview } from "@/components/admin/appearance/PagePreview";
import type { ExampleRequest } from "@/components/admin/appearance/preview-examples";


export function AparenciaForm({ settings, nextServiceLabel }: {
  settings: Omit<SiteSettings, "panelAccessTokenHash">;
  nextServiceLabel: string | null;
}) {
  const router = useRouter();
  // Qual botão foi clicado vem no próprio envio (name="intent" nos botões).
  const boundAction = (prev: SiteSettingsActionState, formData: FormData) =>
    updateSiteSettings(formData.get("intent") === "reset" ? "reset" : "apply", prev, formData);
  const [state, formAction, pending] = useActionState(boundAction, undefined);
  const { formProps, fieldErrors } = useFormSubmit(state, formAction);
  const [color, setColor] = useState(settings.accentColor);
  const [colorStyle, setColorStyle] = useState<ColorStyle>(
    isColorStyle(settings.colorStyle) ? settings.colorStyle : DEFAULT_COLOR_STYLE
  );
  const [heroImage, setHeroImage] = useState<string | null>(settings.heroImagePath);
  const [aboutImage, setAboutImage] = useState<string | null>(settings.aboutImagePath);
  const [home, setHome] = useState(() => readHomeAppearance(settings.homeAppearance));
  const [about, setAbout] = useState(() => readAboutAppearance(settings.aboutAppearance));
  const [tab, setTab] = useState("identity");
  const [exampleRequest, setExampleRequest] = useState<ExampleRequest>();
  const tabs = [{ key: "identity", label: "Identidade visual" }, { key: "home", label: "Página inicial" }, { key: "about", label: "Quem somos" }];

  useEffect(() => {
    if (state?.redirectTo) router.push(state.redirectTo);
  }, [state, router]);

  return (
    <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_440px]">
      <form {...formProps} className="flex flex-col gap-8">
        {state?.error ? <p className="text-sm font-bold text-danger">{state.error}</p> : null}
        {fieldErrors?.homeAppearance ? <p role="alert" className="text-sm font-bold text-danger">Página inicial: {fieldErrors.homeAppearance}</p> : null}
        {fieldErrors?.aboutAppearance ? <p role="alert" className="text-sm font-bold text-danger">Quem somos: {fieldErrors.aboutAppearance}</p> : null}
        <input type="hidden" name="homeAppearance" value={JSON.stringify(home)} />
        <input type="hidden" name="aboutAppearance" value={JSON.stringify(about)} />
        <input type="hidden" name="heroImagePath" value={heroImage || ""} />
        <input type="hidden" name="aboutImagePath" value={aboutImage || ""} />
        <div role="tablist" aria-label="Configurações de aparência" className="flex flex-wrap gap-2">
          {tabs.map((item, index) => <button type="button" role="tab" key={item.key} id={`appearance-tab-${item.key}`} aria-controls={`appearance-panel-${item.key}`} aria-selected={tab === item.key} tabIndex={tab === item.key ? 0 : -1}
            onClick={() => setTab(item.key)} onKeyDown={(event) => {
              const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
              if (next >= 0) { event.preventDefault(); setTab(tabs[next].key); document.getElementById(`appearance-tab-${tabs[next].key}`)?.focus(); }
            }} className={`min-h-11 rounded-full border-2 px-5 text-sm font-extrabold ${tab === item.key ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}>{item.label}</button>)}
        </div>
        <div hidden={tab !== "identity"} role="tabpanel" id="appearance-panel-identity" aria-labelledby="appearance-tab-identity">
        <div className="flex flex-col gap-8">

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-extrabold">Cor de destaque</h2>
          <input type="hidden" name="accentColor" value={color} />
          <ColorPicker value={color} onChange={setColor} />
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-extrabold">Estilo de cores</h2>
            <p className="text-sm text-soft">
              Quanto de cor o site usa nos fundos, faixas e etiquetas. Tudo sai da cor de destaque acima: troque ela e
              os tons acompanham. Veja na prévia ao lado antes de aplicar.
            </p>
          </div>
          <ColorStylePicker color={color} value={colorStyle} onChange={setColorStyle} />
          {fieldErrors?.colorStyle ? <p className="text-sm font-bold text-danger">{fieldErrors.colorStyle}</p> : null}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-extrabold">Dados da igreja</h2>
          <FormField label="Endereço" htmlFor="address" error={fieldErrors?.address}>
            <input
              id="address"
              name="address"
              defaultValue={settings.address ?? ""}
              className={fieldInputClass(!!fieldErrors?.address)}
            />
          </FormField>
          <FormField label="Link do mapa" htmlFor="mapsUrl" error={fieldErrors?.mapsUrl}>
            <input
              id="mapsUrl"
              name="mapsUrl"
              type="url"
              placeholder="https://maps.google.com/..."
              defaultValue={settings.mapsUrl ?? ""}
              className={fieldInputClass(!!fieldErrors?.mapsUrl)}
            />
          </FormField>
          <FormField label="WhatsApp" htmlFor="whatsapp" error={fieldErrors?.whatsapp}>
            <input
              id="whatsapp"
              name="whatsapp"
              placeholder="5527999999999"
              defaultValue={settings.whatsapp ?? ""}
              className={fieldInputClass(!!fieldErrors?.whatsapp)}
            />
          </FormField>
          <FormField label="Chave Pix" htmlFor="pixKey" error={fieldErrors?.pixKey}>
            <input
              id="pixKey"
              name="pixKey"
              defaultValue={settings.pixKey ?? ""}
              className={fieldInputClass(!!fieldErrors?.pixKey)}
            />
            <p className="text-sm text-soft">
              Aparece na seção Contribua. As fotos dos projetos que ficam do lado são cadastradas em{" "}
              <a href="/backstage/projetos" className="font-extrabold underline">
                Projetos
              </a>
              .
            </p>
          </FormField>
          <FormField label="Instagram" htmlFor="instagram" error={fieldErrors?.instagram}>
            <input
              id="instagram"
              name="instagram"
              type="url"
              placeholder="https://instagram.com/..."
              defaultValue={settings.instagram ?? ""}
              className={fieldInputClass(!!fieldErrors?.instagram)}
            />
          </FormField>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-extrabold">E-mails de contato</h2>
            <p className="text-sm text-soft">
              Aparecem no rodapé de todas as páginas e no tira-dúvidas. Deixe vazio o que a igreja não usa.
            </p>
          </div>
          <FormField label="E-mail da Secretaria" htmlFor="secretaryEmail" error={fieldErrors?.secretaryEmail}>
            <input
              id="secretaryEmail"
              name="secretaryEmail"
              type="email"
              placeholder="ex.: secretaria@familiaalicerce.com.br"
              defaultValue={settings.secretaryEmail ?? ""}
              className={fieldInputClass(!!fieldErrors?.secretaryEmail)}
            />
            <p className="text-sm text-soft">Para dúvidas gerais, visitas e pedidos.</p>
          </FormField>
          <FormField label="E-mail do Financeiro" htmlFor="financeEmail" error={fieldErrors?.financeEmail}>
            <input
              id="financeEmail"
              name="financeEmail"
              type="email"
              placeholder="ex.: financeiro@familiaalicerce.com.br"
              defaultValue={settings.financeEmail ?? ""}
              className={fieldInputClass(!!fieldErrors?.financeEmail)}
            />
            <p className="text-sm text-soft">Também aparece na página Contribua, para dúvidas sobre dízimos e ofertas.</p>
          </FormField>
          <FormField label="E-mail do Administrativo" htmlFor="adminEmail" error={fieldErrors?.adminEmail}>
            <input
              id="adminEmail"
              name="adminEmail"
              type="email"
              placeholder="ex.: administrativo@familiaalicerce.com.br"
              defaultValue={settings.adminEmail ?? ""}
              className={fieldInputClass(!!fieldErrors?.adminEmail)}
            />
            <p className="text-sm text-soft">Para parcerias, fornecedores e assuntos da administração.</p>
          </FormField>
        </section>

        <p className="rounded-2xl bg-sand px-5 py-4 text-sm">
          Procurando a live do culto ou os links do YouTube e Spotify? Agora eles ficam no menu{" "}
          <Link href="/backstage/live" className="font-extrabold underline">
            Live
          </Link>
          .
        </p>
        </div>
        </div>
        <div hidden={tab !== "home"} role="tabpanel" id="appearance-panel-home" aria-labelledby="appearance-tab-home">
          <div className="flex flex-col gap-8">
            <HomeEditor value={home} onChange={(value) => { setHome(value); if (value.model !== home.model) setExampleRequest(undefined); }} onExample={(model) => setExampleRequest((previous) => ({ page: "home", model, id: (previous?.id ?? 0) + 1 }))} classicFields={<HomePhotoField label="Foto do topo" hint="A fotografia do modelo clássico, com o próximo culto por cima." value={heroImage} onChange={setHeroImage} fallback={DEFAULT_HERO_IMAGE} error={fieldErrors?.heroImagePath} />} />
            <HomePhotoField label="Foto do bloco Quem somos na página inicial" hint="No bloco Uma família construída sobre a Rocha. Independente do modelo do topo." value={aboutImage} onChange={setAboutImage} fallback={DEFAULT_ABOUT_IMAGE} error={fieldErrors?.aboutImagePath} />
          </div>
        </div>
        <div hidden={tab !== "about"} role="tabpanel" id="appearance-panel-about" aria-labelledby="appearance-tab-about">
          <AboutEditor value={about} onChange={(value) => { setAbout(value); if (value.model !== about.model) setExampleRequest(undefined); }} onExample={(model) => setExampleRequest((previous) => ({ page: "about", model, id: (previous?.id ?? 0) + 1 }))} />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending}
            name="intent"
            value="apply"
            className="rounded-full bg-ink px-8 py-4 text-[15px] font-extrabold text-paper disabled:opacity-50"
          >
            Aplicar no site
          </button>
          <button
            type="submit"
            disabled={pending}
            name="intent"
            value="reset"
            onClick={() => setColor(DEFAULT_ACCENT)}
            className="rounded-full border-2 border-ink px-8 py-4 text-[15px] font-extrabold disabled:opacity-50"
          >
            Restaurar padrão
          </button>
        </div>
      </form>

      <div className="sticky top-6 flex min-w-0 flex-col gap-3">
        <p className="label-caps text-soft">Prévia</p>
        {tab === "identity" ? <ThemePreview color={color} colorStyle={colorStyle} /> : null}
        <PagePreview page={tab === "about" ? "about" : "home"} color={color} colorStyle={colorStyle} home={home} about={about} exampleRequest={exampleRequest} homeAboutImage={aboutImage || DEFAULT_ABOUT_IMAGE} classic={{ imageSrc: heroImage || DEFAULT_HERO_IMAGE, address: settings.address, nextServiceLabel }} />
      </div>
    </div>
  );
}

function HomePhotoField({
  label,
  hint,
  value,
  onChange,
  fallback,
  error,
}: {
  label: string;
  hint: string;
  value: string | null;
  onChange: (url: string | null) => void;
  fallback: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-extrabold">{label}</p>
      <p className="text-sm text-soft">{hint}</p>
      <ImageDrop value={value} onChange={onChange} pathPrefix="home" />
      {value ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="self-start text-sm font-extrabold underline"
        >
          Voltar pra foto padrão
        </button>
      ) : (
        <div className="flex items-center gap-3">
          <span className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-sand">
            <Image src={fallback} alt="" fill sizes="80px" className="object-cover" />
          </span>
          <span className="text-sm text-soft">Usando a foto padrão.</span>
        </div>
      )}
      {error ? <p className="text-sm font-bold text-danger">{error}</p> : null}
    </div>
  );
}

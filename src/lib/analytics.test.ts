import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyAnalyticsLink, isAnalyticsPage, trackEvent } from "./analytics";
import { DEVELOPER_CREDIT, GOOGLE_ANALYTICS_ID } from "./site-config";

afterEach(() => vi.unstubAllGlobals());

describe("páginas acompanhadas", () => {
  it("inclui páginas institucionais e detalhes públicos", () => {
    for (const path of ["/", "/quem-somos", "/ministerios", "/agenda", "/agenda/conferencia/inscricao", "/avisos", "/galeria/encontro", "/contribua", "/visite-nos"]) {
      expect(isAnalyticsPage(path)).toBe(true);
    }
  });
  it("exclui painel, login, API e escalas", () => {
    for (const path of ["/backstage", "/backstage/inscricoes", "/login", "/api/assistente", "/escala/2026-12", "/agenda-privada"]) {
      expect(isAnalyticsPage(path)).toBe(false);
    }
  });
});

describe("cliques", () => {
  const origin = "https://igreja.example";
  it("separa o portfólio do rodapé dos demais sites externos", () => {
    const portfolio = new URL(DEVELOPER_CREDIT.url);
    expect(classifyAnalyticsLink(DEVELOPER_CREDIT.url, origin)).toEqual({
      name: "portfolio_click", parameters: { destination_domain: portfolio.hostname },
    });
    expect(classifyAnalyticsLink(`https://${portfolio.hostname}.example/`, origin)?.name).toBe("outbound_click");
  });
  it("reconhece contatos sem enviar telefone, e-mail ou mensagem", () => {
    expect(classifyAnalyticsLink("https://wa.me/552799135203?text=Ana%20Silva", origin)).toEqual({
      name: "whatsapp_click", parameters: { destination_domain: "wa.me" },
    });
    expect(classifyAnalyticsLink("mailto:ana@example.com", origin)).toEqual({ name: "email_click", parameters: {} });
    expect(classifyAnalyticsLink("tel:552799135203", origin)).toEqual({ name: "phone_click", parameters: {} });
  });
  it("remove parâmetros e fragmentos dos destinos internos", () => {
    expect(classifyAnalyticsLink("/agenda/conferencia/inscricao?nome=Ana#telefone", origin)).toEqual({
      name: "registration_click", parameters: { destination_path: "/agenda/conferencia/inscricao" },
    });
  });
  it("reconhece mapa, redes, calendário e navegação", () => {
    expect(classifyAnalyticsLink("https://www.google.com/maps?q=igreja", origin)?.name).toBe("map_click");
    expect(classifyAnalyticsLink("https://instagram.com/familia", origin)?.name).toBe("social_click");
    expect(classifyAnalyticsLink("/agenda/conferencia/ics", origin)?.name).toBe("calendar_click");
    expect(classifyAnalyticsLink("/quem-somos", origin)?.name).toBe("navigation_click");
  });
  it("ignora painel e protocolos que não representam navegação", () => {
    expect(classifyAnalyticsLink("/backstage?token=segredo", origin)).toBeNull();
    expect(classifyAnalyticsLink("javascript:alert(1)", origin)).toBeNull();
  });
});

describe("envio de eventos", () => {
  it("funciona no servidor e com o script bloqueado", () => {
    expect(() => trackEvent("pix_copy")).not.toThrow();
    vi.stubGlobal("window", { location: { pathname: "/" } });
    expect(() => trackEvent("pix_copy")).not.toThrow();
  });
  it("envia para o GA4 correto com o caminho sem parâmetros", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { location: { pathname: "/contribua" }, gtag });
    trackEvent("pix_copy");
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "pix_copy", {
      page_path: "/contribua", send_to: GOOGLE_ANALYTICS_ID, transport_type: "beacon",
    });
  });
  it("não envia eventos do painel", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { location: { pathname: "/backstage" }, gtag });
    trackEvent("button_click");
    expect(gtag).not.toHaveBeenCalled();
  });
});

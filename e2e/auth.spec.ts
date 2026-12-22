import { test, expect, type Page } from "@playwright/test";
import { clerk, setupClerkTestingToken } from "@clerk/testing/playwright";

/**
 * Grava qualquer exceção JS não tratada (ex.: "shadcn is not defined") e falha
 * o teste se alguma acontecer — é o teste que teria pego o bug da tela em branco.
 * Só escuta `pageerror` (exceção real) — não `console.error`, que também dispara
 * pra coisas esperadas (ex.: o 404 de uma URL que a gente testa de propósito).
 */
function trackPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test.describe("proteção do /backstage", () => {
  test("sem sessão, /backstage redireciona pro /login com o redirect_url certo", async ({ page }) => {
    const errors = trackPageErrors(page);

    const response = await page.goto("/backstage");
    expect(response?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/login\?redirect_url=/);
    expect(new URL(page.url()).searchParams.get("redirect_url")).toContain("/backstage");

    expect(errors, `Erros de JS na página: ${errors.join("\n")}`).toEqual([]);
  });

  test("a página de /login renderiza o formulário de verdade do Clerk (não fica em branco)", async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto("/login");

    // Regressão do bug "Uncaught ReferenceError: shadcn is not defined": o
    // widget do Clerk precisa montar e mostrar um campo pra digitar o e-mail.
    await expect(page.locator("input[name='identifier'], input[type='email']").first()).toBeVisible({
      timeout: 15_000,
    });

    expect(errors, `Erros de JS na página: ${errors.join("\n")}`).toEqual([]);
  });
});

test.describe("navegação em rota inexistente", () => {
  test("uma URL que não existe mostra 404 e voltar não deixa a aplicação num estado quebrado", async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto("/");
    await page.goto("/essa-rota-nao-existe-1234");
    expect(page.url()).toContain("/essa-rota-nao-existe-1234");
    await expect(page.getByText(/404|não encontrada|not found/i).first()).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL("/");
    // A home precisa continuar funcional depois do "voltar" — não uma página em branco.
    await expect(page.locator("body")).not.toBeEmpty();

    expect(errors, `Erros de JS na página: ${errors.join("\n")}`).toEqual([]);
  });
});

test.describe("sessão autenticada", () => {
  test.skip(!process.env.E2E_ADMIN_EMAIL, "defina E2E_ADMIN_EMAIL no .env.local pra rodar este teste");

  test("um admin de verdade consegue logar e chegar no painel", async ({ page }) => {
    const errors = trackPageErrors(page);

    await setupClerkTestingToken({ page });
    await page.goto("/login");
    await clerk.signIn({ page, emailAddress: process.env.E2E_ADMIN_EMAIL! });

    await page.goto("/backstage");
    await expect(page).toHaveURL("/backstage");

    const tokenInput = page.getByPlaceholder("Token de acesso");
    const painel = page.getByText("Painel da equipe");
    await expect(tokenInput.or(painel)).toBeVisible();
    if (await tokenInput.isVisible()) {
      test.skip(!process.env.E2E_PANEL_TOKEN, "defina E2E_PANEL_TOKEN para testar o painel com token ativo");
      await tokenInput.fill(process.env.E2E_PANEL_TOKEN!);
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(painel).toBeVisible();
      const cookies = await page.context().cookies(page.url());
      const gate = cookies.find((cookie) => cookie.name === "fa_panel_gate");
      expect(gate?.httpOnly).toBe(true);
      expect(gate?.expires).toBeGreaterThan(Date.now() / 1000 + 29 * 86_400);
    }

    await page.reload();
    await expect(painel).toBeVisible();
    await expect(tokenInput).toHaveCount(0);

    expect(errors, `Erros de JS na página: ${errors.join("\n")}`).toEqual([]);
  });
});

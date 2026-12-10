"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SignUp, useAuth } from "@clerk/nextjs";
import { Suspense, useEffect } from "react";
import { SITE_NAME } from "@/lib/site-config";

/**
 * Onde cai quem clica no convite por e-mail (redirectUrl do convite em
 * src/lib/actions/staff.ts). Não é cadastro público: o Clerk só aceita criar
 * conta aqui com o "__clerk_ticket" do convite (deixe o Clerk em "Restricted"
 * em Configure > Restrictions). Sem convite no link, a página manda pro login.
 */
export default function AcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <AcceptInvite />
    </Suspense>
  );
}

function AcceptInvite() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const hasTicket = params.has("__clerk_ticket");
  // As etapas seguintes do cadastro (ex.: /aceitar-convite/continue) não levam o ticket na URL.
  const midFlow = pathname !== "/aceitar-convite";

  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace("/backstage");
  }, [isLoaded, isSignedIn, router]);

  if (isLoaded && isSignedIn) {
    return (
      <p className="p-6 text-center" role="status">
        Entrando no painel…
      </p>
    );
  }

  if (!hasTicket && !midFlow) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="flex max-w-sm flex-col items-center gap-4 text-center">
          <h1 className="text-2xl font-extrabold">Entrar na equipe</h1>
          <p className="text-[15px] text-soft">
            Essa página abre pelo link do convite que chega no e-mail. Já criou sua senha? É só entrar.
          </p>
          <Link href="/login" className="rounded-full bg-ink px-6 py-3 text-[15px] font-extrabold text-paper">
            Ir para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <div className="flex max-w-sm flex-col gap-1 text-center">
        <h1 className="text-2xl font-extrabold">Bem-vindo(a) à equipe {SITE_NAME}</h1>
        <p className="text-[15px] text-soft">Crie sua senha pra entrar no painel.</p>
      </div>
      <SignUp routing="path" path="/aceitar-convite" signInUrl="/login" fallbackRedirectUrl="/backstage" />
    </div>
  );
}

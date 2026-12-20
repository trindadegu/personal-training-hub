import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { clearStudentSession } from "@/lib/session";
import type { StudentSession } from "@/lib/types";
import { getStudentMe, logoutStudent } from "@/lib/api/auth";
import {
  AlertTriangle,
  CalendarDays,
  Dumbbell,
  LogOut,
  NotebookPen,
  User,
  Wallet,
} from "lucide-react";
import { PaymentTestModeBanner } from "@/components/app/payment-test-banner";
import { WhatsappFab } from "@/components/app/whatsapp-fab";
import { myHasOverdueFn } from "@/lib/api/checkout.functions";

export const Route = createFileRoute("/aluno")({
  component: AlunoLayout,
  head: () => ({
    meta: [
      { title: "Meu painel — Acessoria Atlântida" },
      { name: "description", content: "Área do aluno: treinos, check-in e pagamentos." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function AlunoLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<StudentSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Server-verified check via httpOnly session cookie. The localStorage
      // entry is only a UX hint (e.g. greeting name) and cannot be trusted.
      try {
        const me = await getStudentMe();
        if (cancelled) return;
        if (!me) {
          clearStudentSession();
          setReady(true);
          navigate({ to: "/login" });
          return;
        }
        setSession({ id: me.id, name: me.nome, expiresAt: Date.now() + 1000 * 60 * 60 * 24 });
        setReady(true);
      } catch {
        if (cancelled) return;
        clearStudentSession();
        setReady(true);
        navigate({ to: "/login" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (!ready || !session) return null;

  const tabs = [
    { to: "/aluno", label: "Treino", icon: Dumbbell, exact: true },
    { to: "/aluno/historico", label: "Histórico", icon: CalendarDays, exact: false },
    { to: "/aluno/anotacoes", label: "Anotações", icon: NotebookPen, exact: false },
    { to: "/aluno/pagamentos", label: "Pagamentos", icon: Wallet, exact: false },
    { to: "/aluno/perfil", label: "Perfil", icon: User, exact: false },
  ] as const;

  return (
    <div className="min-h-screen bg-background pb-24">
      <PaymentTestModeBanner />
      <OverdueBanner />
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[image:var(--gradient-primary)] text-primary-foreground shadow-[var(--shadow-md)]">
              <Dumbbell className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Olá,</p>
              <p className="font-display font-semibold leading-none">{session.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={async () => {
                try {
                  await logoutStudent();
                } catch {
                  /* ignore */
                }
                clearStudentSession();
                navigate({ to: "/login" });
              }}
              aria-label="Sair"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Outlet />
      </main>
      <WhatsappFab
        label="Atendimento do personal"
        message={`Olá! Sou ${session.name} e preciso de atendimento pelo app.`}
        showPhone
        bottomClassName="bottom-24"
      />

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur">
        <div className="container mx-auto grid max-w-xl grid-cols-5 px-2 py-2">
          {tabs.map((t) => {
            const active = t.exact
              ? location.pathname === t.to
              : location.pathname.startsWith(t.to);
            const Icon = t.icon;
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors ${
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function OverdueBanner() {
  const { data } = useQuery({
    queryKey: ["my-overdue"],
    queryFn: () => myHasOverdueFn(),
    refetchInterval: 30000,
  });
  if (!data?.overdue) return null;
  return (
    <Link
      to="/aluno/pagamentos"
      className="flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-center text-sm font-semibold text-destructive-foreground"
    >
      <AlertTriangle className="h-4 w-4" />
      Mensalidade em atraso — toque para pagar agora
    </Link>
  );
}

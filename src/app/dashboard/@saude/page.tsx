"use client";

import { useEffect, useState, useCallback } from "react";
import { Syringe, ShieldCheck, CalendarClock, HeartPulse } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/ui/page-header";
import { SectionHead } from "@/components/ui/section-head";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertListCard, type AlertItem } from "@/components/dashboard/alert-list-card";
import {
  HerdProtocolCalendarCard,
  ProtocolCompliance,
} from "@/components/health/herd-protocol-calendar-card";

// ─── Types ──────────────────────────────────────────────────────────────────

interface HealthReminders {
  upcoming: Array<{
    id: string;
    bovineEarTag: string;
    bovineName: string | null;
    eventType: string;
    productName: string | null;
    nextDueDate: string;
    daysUntilDue: number;
  }>;
  withdrawals: Array<{
    id: string;
    bovineEarTag: string;
    bovineName: string | null;
    eventType: string;
    productName: string | null;
    withdrawalEndDate: string;
    daysRemaining: number;
  }>;
  counts: { upcoming: number; overdue: number; withdrawals: number };
}

// ─── Helpers (mirror the dashboard agenda formatting) ───────────────────────

const bovinoHref = (earTag: string) => `/dashboard/bovino/${encodeURIComponent(earTag)}`;

const fmtDate = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("pt-BR");

const HEALTH_EVENT_LABELS: Record<string, string> = {
  "vacinação": "Vacinação",
  "vermifugação": "Vermifugação",
  "tratamento": "Tratamento",
  "exame": "Exame",
  "consulta veterinária": "Consulta",
  "outro": "Outro",
};

const healthMeta = (eventType: string, productName: string | null) =>
  `${HEALTH_EVENT_LABELS[eventType] ?? eventType}${productName ? ` · ${productName}` : ""}`;

function dueUrgencyInfo(days: number) {
  if (days < 0)
    return {
      label: days === -1 ? "Atrasado 1d" : `Atrasado ${Math.abs(days)}d`,
      className: "bg-red-100 text-red-700 border-red-200",
    };
  if (days === 0) return { label: "Hoje", className: "bg-red-50 text-red-600 border-red-200" };
  if (days <= 7) return { label: `${days}d`, className: "bg-red-50 text-red-600 border-red-200" };
  if (days <= 14) return { label: `${days}d`, className: "bg-amber-50 text-amber-600 border-amber-200" };
  return { label: `${days}d`, className: "bg-slate-50 text-slate-600 border-slate-200" };
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function SaudePage() {
  const [reminders, setReminders] = useState<HealthReminders | null>(null);
  const [protocolCompliance, setProtocolCompliance] = useState<ProtocolCompliance[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchReminders = useCallback(async () => {
    try {
      const res = await fetch("/api/bovinos/saude/reminders");
      if (!res.ok) throw new Error();
      setReminders(await res.json());
    } catch {
      // Non-blocking: the page still renders the rest.
    }
  }, []);

  const fetchProtocolCompliance = useCallback(async () => {
    try {
      const res = await fetch("/api/bovinos/saude/protocolos/compliance");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setProtocolCompliance(data.protocols ?? []);
    } catch {
      setProtocolCompliance([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      await Promise.all([fetchReminders(), fetchProtocolCompliance()]);
      setIsLoading(false);
    })().catch(() => {
      setIsLoading(false);
      toast.error("Não foi possível carregar os dados de saúde.");
    });
  }, [fetchReminders, fetchProtocolCompliance]);

  // Recording a manejo affects both compliance and the reminders agenda.
  const refetchAll = useCallback(() => {
    fetchProtocolCompliance();
    fetchReminders();
  }, [fetchProtocolCompliance, fetchReminders]);

  const upcomingHealth = reminders?.upcoming ?? [];
  const activeWithdrawals = reminders?.withdrawals ?? [];
  const overdueHealthCount = reminders?.counts.overdue ?? 0;

  const healthItems: AlertItem[] = upcomingHealth.map((h) => ({
    key: h.id,
    href: bovinoHref(h.bovineEarTag),
    primary: h.bovineEarTag,
    secondary: h.bovineName,
    meta: healthMeta(h.eventType, h.productName),
    date: fmtDate(h.nextDueDate),
    badge: dueUrgencyInfo(h.daysUntilDue),
  }));

  const withdrawalItems: AlertItem[] = activeWithdrawals.map((w) => ({
    key: w.id,
    href: bovinoHref(w.bovineEarTag),
    primary: w.bovineEarTag,
    secondary: w.bovineName,
    meta: healthMeta(w.eventType, w.productName),
    date: fmtDate(w.withdrawalEndDate),
    datePrefix: "até ",
    badge: {
      label:
        w.daysRemaining === 0
          ? "Termina hoje"
          : `${w.daysRemaining}d restante${w.daysRemaining === 1 ? "" : "s"}`,
      className: "bg-red-50 text-red-600 border-red-200",
    },
  }));

  const healthHeaderBadge =
    overdueHealthCount > 0
      ? {
          label: `${overdueHealthCount} ${overdueHealthCount === 1 ? "atrasado" : "atrasados"}`,
          className: "bg-red-100 text-red-700 border-red-200",
        }
      : upcomingHealth.length > 0
        ? {
            label: `${upcomingHealth.length} ${upcomingHealth.length === 1 ? "agendado" : "agendados"}`,
            className: "bg-amber-50 text-amber-700 border-amber-200",
          }
        : null;

  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">
      <PageHeader
        className="mb-6"
        title="Saúde"
        description="Protocolos sanitários, próximos manejos e carências do rebanho em um só lugar."
      />

      {isLoading ? (
        <div className="space-y-10">
          <Skeleton className="h-8 w-56" />
          <Card className="gap-0">
            <CardContent className="space-y-3 pt-6">
              {[...Array(3)].map((_, j) => <Skeleton key={j} className="h-10" />)}
            </CardContent>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <Card key={i} className="gap-0">
                <CardContent className="space-y-3 pt-6">
                  {[...Array(3)].map((_, j) => <Skeleton key={j} className="h-10" />)}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* ── Calendário sanitário (protocolos) ─────────────────────── */}
          <section>
            <SectionHead
              icon={CalendarClock}
              title="Calendário sanitário"
              sub="Protocolos definem quem precisa de vacina, vermífugo ou campanha — e quando. Clique para ver os animais e registrar o manejo."
            />
            <HerdProtocolCalendarCard protocols={protocolCompliance} onChanged={refetchAll} />
          </section>

          {/* ── Agenda sanitária (reminders) ──────────────────────────── */}
          <section>
            <SectionHead
              icon={HeartPulse}
              title="Agenda sanitária"
              sub="Manejos previstos e carências em andamento"
            />
            <div className="grid gap-4 lg:grid-cols-2">
              <AlertListCard
                icon={Syringe}
                title="Próximos manejos"
                headerBadge={healthHeaderBadge}
                items={healthItems}
                empty={{ icon: Syringe, text: "Nenhum manejo sanitário previsto nos próximos 30 dias" }}
              />
              <AlertListCard
                icon={ShieldCheck}
                title="Carências ativas"
                info={{
                  label: "Carência",
                  description:
                    "Período após uma medicação em que o leite ou a carne do animal não podem ser vendidos. Espere a carência terminar antes de comercializar.",
                }}
                headerBadge={
                  activeWithdrawals.length > 0
                    ? {
                        label: `${activeWithdrawals.length} ${activeWithdrawals.length === 1 ? "animal" : "animais"}`,
                        className: "bg-red-50 text-red-600 border-red-200",
                      }
                    : null
                }
                items={withdrawalItems}
                empty={{ icon: ShieldCheck, text: "Nenhuma carência ativa — todos os produtos liberados" }}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

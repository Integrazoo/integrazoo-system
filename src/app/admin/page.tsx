"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Shield,
  Beef,
  Weight,
  TrendingUp,
  HeartPulse,
  LogOut,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/ui/page-header";

type BovineStatus = "ativo" | "vendido" | "finalizado" | "morto";

type AdminStats = {
  users: {
    total: number;
    admins: number;
    recent: {
      id: string;
      name: string;
      email: string;
      role: "USER" | "ADMIN";
      createdAt: string;
    }[];
  };
  bovines: {
    total: number;
    active: number;
    byStatus: { status: BovineStatus; count: number }[];
  };
  records: {
    weighings: number;
    disposals: number;
    reproductiveEvents: number;
  };
};

const STATUS_LABELS: Record<BovineStatus, string> = {
  ativo: "Ativo",
  vendido: "Vendido",
  finalizado: "Finalizado",
  morto: "Morto",
};

const STATUS_COLORS: Record<BovineStatus, string> = {
  ativo: "bg-primary",
  vendido: "bg-amber-500",
  finalizado: "bg-slate-400",
  morto: "bg-rose-500",
};

function StatCard({
  title,
  value,
  icon: Icon,
  loading,
  href,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  loading: boolean;
  href?: string;
}) {
  const inner = (
    <Card className={href ? "transition-colors hover:border-primary/40" : ""}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="text-3xl font-bold tabular-nums">{value}</p>
        )}
      </CardContent>
    </Card>
  );
  return href ? (
    <Link
      href={href}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {inner}
    </Link>
  ) : (
    inner
  );
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setStats)
      .catch(() => toast.error("Não foi possível carregar as estatísticas."))
      .finally(() => setLoading(false));
  }, []);

  const totalBovines = stats?.bovines.total ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Visão geral"
        description="Estatísticas globais da plataforma INTEGRAZOO."
      />

      {/* Primary stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total de Usuários"
          value={stats?.users.total ?? 0}
          icon={Users}
          loading={loading}
          href="/admin/usuarios"
        />
        <StatCard
          title="Administradores"
          value={stats?.users.admins ?? 0}
          icon={Shield}
          loading={loading}
          href="/admin/usuarios"
        />
        <StatCard
          title="Total de Bovinos"
          value={stats?.bovines.total ?? 0}
          icon={Beef}
          loading={loading}
        />
        <StatCard
          title="Bovinos Ativos"
          value={stats?.bovines.active ?? 0}
          icon={TrendingUp}
          loading={loading}
        />
      </div>

      {/* Records row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pesagens Registradas"
          value={stats?.records.weighings ?? 0}
          icon={Weight}
          loading={loading}
        />
        <StatCard
          title="Eventos Reprodutivos"
          value={stats?.records.reproductiveEvents ?? 0}
          icon={HeartPulse}
          loading={loading}
        />
        <StatCard
          title="Saídas Registradas"
          value={stats?.records.disposals ?? 0}
          icon={LogOut}
          loading={loading}
        />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Bovines by status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bovinos por Status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))
              : (["ativo", "vendido", "finalizado", "morto"] as BovineStatus[]).map(
                  (status) => {
                    const entry = stats?.bovines.byStatus.find(
                      (s) => s.status === status
                    );
                    const n = entry?.count ?? 0;
                    const pct = totalBovines > 0 ? (n / totalBovines) * 100 : 0;
                    return (
                      <div key={status} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">
                            {STATUS_LABELS[status]}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {n}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${STATUS_COLORS[status]} transition-all`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  }
                )}
          </CardContent>
        </Card>

        {/* Recent users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Usuários Recentes</CardTitle>
            <Link
              href="/admin/usuarios"
              className="text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              Ver todos
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 p-0 pb-2">
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-6 py-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-14" />
                  </div>
                ))
              : stats?.users.recent.map((u, i) => (
                  <div key={u.id}>
                    {i > 0 && <Separator />}
                    <div className="flex items-center justify-between px-6 py-2">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{u.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {u.email}
                        </span>
                      </div>
                      {u.role === "ADMIN" ? (
                        <Badge variant="default" className="gap-1 text-xs">
                          <Shield className="h-3 w-3" />
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Usuário
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

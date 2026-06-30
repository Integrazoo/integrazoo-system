'use client'
import { Button } from "@/components/ui/button"
import { AlertCircleIcon, Eye, EyeOff } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { EarTag } from "@/components/landing/marks"

import { authClient } from "@/lib/auth-client"

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await authClient.signIn.email(
      {
        email,
        password,
        callbackURL: "/dashboard",
        rememberMe: true,
      },
      {
        onRequest: () => {
          setIsLoading(true);
          setErrorMessage("");
        },
        onResponse: () => {
          setIsLoading(false);
        },
        onError: ({ error }) => {
          setErrorMessage(error.message);
        },
        onSuccess: () => {
          setErrorMessage("");
          toast.success("Login feito. Abrindo seu painel…");
        },
      },
    );
  };

  return (
    <Card className="w-full border-border shadow-sm">
      <CardHeader className="justify-items-center gap-3 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground [--lp-hole:var(--color-primary)]">
          <EarTag className="size-8" title="INTEGRAZOO" />
        </div>
        <div className="space-y-1.5">
          <CardTitle className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-ink">
            Entrar no INTEGRAZOO
          </CardTitle>
          <CardDescription className="text-[15px] text-muted-foreground">
            Acesse o registro do seu rebanho — animal por animal.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid gap-2">
            <Label htmlFor="email" className="text-sm font-medium text-ink">
              E-mail
            </Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="voce@fazenda.com.br"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!errorMessage}
              className="h-11"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="password" className="text-sm font-medium text-ink">
              Senha
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Sua senha"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errorMessage}
                className="h-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted-foreground transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? (
                  <EyeOff className="size-5" aria-hidden />
                ) : (
                  <Eye className="size-5" aria-hidden />
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Não foi possível entrar</AlertTitle>
              <AlertDescription>
                <p>Confira seu e-mail e sua senha e tente de novo.</p>
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base hover:bg-primary-dark"
            disabled={isLoading}
          >
            {isLoading ? "Entrando…" : "Entrar"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Ainda não tem conta?{" "}
            <Link
              href="/signup"
              className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
            >
              Criar conta grátis
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}

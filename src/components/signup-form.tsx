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
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { EarTag } from "@/components/landing/marks"

import { authClient } from "@/lib/auth-client"

export function SignUpForm() {
  const router = useRouter();

  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    await authClient.signUp.email(
      {
        email,
        name: userName,
        password,
        callbackURL: "/dashboard",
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
          toast.success("Conta criada. Bem-vindo ao INTEGRAZOO!");
          router.push("/dashboard");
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
            Criar conta grátis
          </CardTitle>
          <CardDescription className="text-[15px] text-muted-foreground">
            Comece a registrar seu rebanho — leva menos de um minuto.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid gap-2">
            <Label htmlFor="name" className="text-sm font-medium text-ink">
              Seu nome
            </Label>
            <Input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Ex.: João da Silva"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="h-11"
            />
          </div>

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
                autoComplete="new-password"
                placeholder="Crie uma senha"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (confirmPassword) {
                    setPasswordError(
                      e.target.value !== confirmPassword
                        ? "As senhas não coincidem."
                        : "",
                    );
                  }
                }}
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

          <div className="grid gap-2">
            <Label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-ink"
            >
              Confirme a senha
            </Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha"
              required
              value={confirmPassword}
              aria-invalid={!!passwordError}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setPasswordError(
                  password !== e.target.value
                    ? "As senhas não coincidem."
                    : "",
                );
              }}
              className="h-11"
            />
            {passwordError && (
              <p className="text-sm font-medium text-destructive">
                {passwordError}
              </p>
            )}
          </div>

          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Não foi possível criar a conta</AlertTitle>
              <AlertDescription>
                <p>{errorMessage}</p>
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-base hover:bg-primary-dark"
            disabled={isLoading || password !== confirmPassword || password === ""}
          >
            {isLoading ? "Criando conta…" : "Criar conta"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link
              href="/login"
              className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm"
            >
              Fazer login
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}

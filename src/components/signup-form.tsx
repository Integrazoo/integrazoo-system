'use client'
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { AlertCircleIcon, CheckCircle2Icon, PopcornIcon } from "lucide-react"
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

import { authClient } from "@/lib/auth-client"

export function SignUpForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const router = useRouter();

  const [userName, setUserName] = useState("");
  const [email, setemail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleSubmit = async (event : React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (password !== confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }

    const { data, error } = await authClient.signUp.email({
        email,
        name : userName,
        password,
        callbackURL: "/dashboard", 

    }, {
       onRequest: () => {
        setIsLoading(true);
       },
       onResponse: () => {
        setIsLoading(false);
       },
       onError: ({error}) => {
        setErrorMessage(error.message);
       },
       onSuccess: () => {
        setErrorMessage("");
        router.push('/dashboard')
       }
    });


  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Crie sua conta</CardTitle>
          <CardDescription>
            Digite seu e-mail e senha abaixo para criar sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-3">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Seu Nome"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setemail(e.target.value)}
                />
              </div>
              <div className="grid gap-3">
                <div className="flex items-center">
                  <Label htmlFor="password">Senha</Label>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="flex items-center">
                  <Label htmlFor="confirmPassword">Confirme a Senha</Label>
                </div>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                  setConfirmPassword(e.target.value);
                    if (password !== e.target.value) {
                      setPasswordError("As senhas não coincidem.");
                    } else {
                      setPasswordError("");
                    }
                  }}
                />
                {passwordError && <p className="text-sm text-red-500 mt-1">{passwordError}</p>}
                { errorMessage == "" ? "" : 
                (<Alert variant="destructive">
                  <AlertCircleIcon />
                  <AlertTitle>Não foi possivel fazer o login.</AlertTitle>
                  <AlertDescription>
                    <p>{errorMessage}</p>
                    <ul className="list-inside list-disc text-sm">
                      <li>Confira sua senha.</li>
                      <li>Confira seu email.</li>
                    </ul>
                  </AlertDescription>
                </Alert>
                )}

              </div>
              <div className="flex flex-col gap-3">
                <Button type="submit" className="w-full" disabled={isLoading || password !== confirmPassword || password === ""}  >
                  {isLoading ? "Criando conta..." : "Criar conta"}
                </Button>
                {/* <Button variant="outline" className="w-full">
                  Login with Google
                </Button> */}
              </div>
            </div>
            <div className="mt-4 text-center text-sm">
              Já possui uma conta?{" "}
              <a href="/login" className="underline underline-offset-4">
                Fazer login.
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

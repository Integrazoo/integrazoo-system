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

import { authClient } from "@/lib/auth-client"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {

  const [email, setemail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event : React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { data, error } = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/dashboard", //MUST CHANGE THIS LATER!!!!!!!!!!!!!!!
        rememberMe: true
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
       }
    });


  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Faça login na sua conta</CardTitle>
          <CardDescription>
            Digite seu e-mail abaixo para acessar sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col gap-6">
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
                  <a
                    href="#"
                    className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
                  >
                    Esqueceu sua senha?
                  </a>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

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
                <Button type="submit" className="w-full" disabled={isLoading}  >
                  {isLoading ? "Fazendo login..." : "Login"}
                </Button>
                {/* <Button variant="outline" className="w-full">
                  Login with Google
                </Button> */}
              </div>
            </div>
            <div className="mt-4 text-center text-sm">
              Não tem uma conta?{" "}
              <a href="/signup" className="underline underline-offset-4">
                Criar conta
              </a>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

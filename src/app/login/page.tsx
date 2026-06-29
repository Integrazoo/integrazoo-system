import { LoginForm } from "@/components/login-form"

export default function Page() {
  return (
    <div className="container flex justify-center items-center h-full">
      <div className="w-full max-w-md flex justify-center items-center p-6">
        <LoginForm></LoginForm>
      </div>
    </div>
  )
}

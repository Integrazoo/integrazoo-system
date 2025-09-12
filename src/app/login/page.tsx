import { LoginForm } from "@/components/login-form"

export default function Page() {
  return (
    <div className="grow flex align-middle w-full items-center justify-center p-6 md:p-10">
      <div className="w-full  max-w-sm">
        <LoginForm></LoginForm>
      </div>
    </div>
  )
}

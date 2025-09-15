import { SignUpForm } from "@/components/signup-form"

export default function Page() {
  return (
    <div className="container flex justify-center align-middle">
      <div className="w-full max-w-md flex justify-center items-center p-6">
        <SignUpForm />
      </div>
    </div>
  )
}

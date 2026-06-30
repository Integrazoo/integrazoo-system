import { SignUpForm } from "@/components/signup-form"

export default function Page() {
  return (
    <div className="flex w-full items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <SignUpForm />
      </div>
    </div>
  )
}

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
    const session = await auth.api.getSession({
        headers: await headers()
    })

    if(!session) {
        redirect("/login")
    }

    return (
        <div className="flex justify-center align-middle w-full h-full">
            <h1 className="text-3xl font-bold" > Bem vindo {session.user.name}, essa página ainda será implementada no futuro.</h1>
        </div>
    )
}
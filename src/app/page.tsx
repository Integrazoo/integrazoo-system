import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, RedirectType } from "next/navigation";

import "@/components/landing/landing.css";
import { Cover } from "@/components/landing/hero";
import { Guide } from "@/components/landing/guide";
import { Footer } from "@/components/landing/closing";

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session?.user) {
    redirect("/dashboard", RedirectType.replace);
  }

  return (
    // self-start + w-full opt out of the shared <main> flex stretch so the
    // page sizes to its content and scrolls naturally.
    <div className="lp-root w-full self-start">
      <Cover />
      <Guide />
      <Footer />
    </div>
  );
}

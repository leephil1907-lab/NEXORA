import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/site/sign-in-form";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your NEXORA creative studio with a secure email link."
};

export default function SignInPage() {
  return (
    <>
    <Navbar />
    <Suspense fallback={<div className="min-h-screen" />}>
      <SignInForm />
    </Suspense>
    <Footer />
    </>
  );
}

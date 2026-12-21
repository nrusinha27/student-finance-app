"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASSWORD } from "@/lib/demoAccount";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleLogin() {
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push("/hub");
    } else {
      const data = await res.json();
      setError(data.error || "Something went wrong.");
    }
  }

  return (
    <div className="max-w-sm animate-fade-up">
      <h2 className="font-display text-3xl mb-6">Log in</h2>
      <input
        className="border border-sand rounded-lg px-3 py-2 w-full mb-3 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
        placeholder="you@college.edu"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        type="email"
      />
      <input
        className="border border-sand rounded-lg px-3 py-2 w-full mb-3 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleLogin()}
        type="password"
      />
      {error && <p className="text-clay text-sm mb-3 animate-fade-in">{error}</p>}
      <button
        onClick={() => handleLogin()}
        className="bg-moss text-paper px-5 py-2 rounded-lg w-full hover:opacity-90 active:scale-95 transition-all"
      >
        Log in
      </button>
      <button
        type="button"
        onClick={() => {
          setEmail(DEMO_ACCOUNT_EMAIL);
          setPassword(DEMO_ACCOUNT_PASSWORD);
        }}
        className="border border-sand text-ink px-5 py-2 rounded-lg w-full mt-3 hover:bg-mint transition-colors"
      >
        Use demo account
      </button>
      <p className="text-sm text-ink/60 mt-4">
        No account?{" "}
        <Link href="/signup" className="text-moss hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}

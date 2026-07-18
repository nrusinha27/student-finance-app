"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSignup() {
    setError("");
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push("/dashboard");
    } else {
      const data = await res.json();
      setError(data.error || "Something went wrong.");
    }
  }

  return (
    <div className="max-w-sm animate-fade-up">
      <h2 className="font-display text-3xl mb-6">Create account</h2>
      <input
        className="border border-sand rounded-lg px-3 py-2 w-full mb-3 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
        placeholder="you@college.edu"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        type="email"
      />
      <input
        className="border border-sand rounded-lg px-3 py-2 w-full mb-3 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
        placeholder="Password (min 6 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSignup()}
        type="password"
      />
      {error && <p className="text-clay text-sm mb-3 animate-fade-in">{error}</p>}
      <button
        onClick={handleSignup}
        className="bg-moss text-paper px-5 py-2 rounded-lg w-full hover:opacity-90 active:scale-95 transition-all"
      >
        Sign up
      </button>
    </div>
  );
}

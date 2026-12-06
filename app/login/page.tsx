
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function signUp() {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setMessage(
      error
        ? error.message
        : "Controleer je e-mail om je account te bevestigen."
    );

    setLoading(false);
  }

  async function signIn() {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    } else {
      window.location.href = "/";
    }
  }

  async function googleLogin() {
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#080510] text-white px-5 py-12">

      {/* Animated purple background */}
      <div className="absolute w-[500px] h-[500px] bg-purple-700/20 rounded-full blur-[130px] -top-40 -left-40 animate-pulse" />
      <div className="absolute w-[450px] h-[450px] bg-violet-600/20 rounded-full blur-[130px] -bottom-40 -right-40 animate-pulse" />

      {/* Background decoration */}
      <div className="absolute inset-0 opacity-[0.12] pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(190,140,255,0.5) 1px, transparent 1px)",
          backgroundSize: "35px 35px",
        }}
      />

      {/* Main glass panel */}
      <div className="relative z-10 w-full max-w-[430px] fade-in">

        <div className="relative overflow-hidden rounded-[36px] border border-purple-300/20 bg-gradient-to-br from-white/[0.12] via-purple-900/[0.15] to-black/40 backdrop-blur-3xl p-8 sm:p-10 shadow-[0_30px_100px_rgba(80,30,140,0.25),inset_0_1px_2px_rgba(255,255,255,0.15)]">

          {/* Glass reflection */}
          <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />

          <div className="relative z-10">

            {/* Logo */}
            <div className="text-center mb-9">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-5 border border-purple-300/30 bg-purple-500/10 shadow-[0_0_40px_rgba(145,71,255,0.25)]">
                <span className="text-3xl font-bold text-purple-200">✦</span>
              </div>

              <h1 className="text-4xl font-bold tracking-tight">
                OneAI <span className="text-purple-400">2.0</span>
              </h1>

              <p className="text-purple-200/50 text-sm mt-3">
                Your intelligence. Your universe.
              </p>
            </div>

            {/* Heading */}
            <div className="mb-7">
              <h2 className="text-2xl font-semibold">
                Welkom terug.
              </h2>
              <p className="text-white/40 text-sm mt-2">
                Log in en ontdek de mogelijkheden.
              </p>
            </div>

            {/* Email */}
            <label className="block text-xs text-purple-200/70 mb-2">
              E-mailadres
            </label>

            <input
              type="email"
              placeholder="naam@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mb-5 rounded-2xl border border-white/10 bg-black/25 px-5 py-4 text-white placeholder:text-white/25 outline-none transition-all duration-300 focus:border-purple-400/60 focus:bg-purple-500/10 focus:shadow-[0_0_25px_rgba(145,71,255,0.12)]"
            />

            {/* Password */}
            <label className="block text-xs text-purple-200/70 mb-2">
              Wachtwoord
            </label>

            <input
              type="password"
              placeholder="Je wachtwoord"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mb-6 rounded-2xl border border-white/10 bg-black/25 px-5 py-4 text-white placeholder:text-white/25 outline-none transition-all duration-300 focus:border-purple-400/60 focus:bg-purple-500/10 focus:shadow-[0_0_25px_rgba(145,71,255,0.12)]"
            />

            {/* Sign in */}
            <button
              onClick={signIn}
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-violet-500 p-4 font-semibold shadow-[0_8px_30px_rgba(130,60,220,0.25)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(145,71,255,0.45)] active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Even wachten..." : "Inloggen"}
            </button>

            {/* Sign up */}
            <button
              onClick={signUp}
              disabled={loading}
              className="w-full mt-3 rounded-2xl border border-purple-300/20 bg-white/[0.04] p-4 font-semibold text-purple-100 transition-all duration-300 hover:bg-purple-500/10 hover:border-purple-300/40 active:scale-[0.98] disabled:opacity-50"
            >
              Account aanmaken
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-6">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-white/30">OF</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            {/* Google */}
            <button
              onClick={googleLogin}
              disabled={loading}
              className="w-full rounded-2xl border border-white/10 bg-white/[0.06] p-4 font-medium text-white/80 transition-all duration-300 hover:bg-white/[0.12] hover:border-white/20 hover:-translate-y-0.5 disabled:opacity-50"
            >
              G Verdergaan met Google
            </button>

            {/* Message */}
            {message && (
              <div className="mt-5 rounded-xl border border-purple-400/20 bg-purple-500/10 p-4 text-center text-sm text-purple-200">
                {message}
              </div>
            )}

          </div>
        </div>

        <p className="text-center text-white/25 text-xs mt-7 tracking-widest">
          ONEAI 2.0 · POWERED BY INTELLIGENCE
        </p>

      </div>
    </main>
  );
}

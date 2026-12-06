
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

    setMessage(error ? error.message : "Controleer je e-mail om je account te bevestigen.");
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
    } else {
      window.location.href = "/";
    }

    setLoading(false);
  }

  async function googleLogin() {
    setLoading(true);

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
    <main className="min-h-screen flex items-center justify-center bg-[#080b16] text-white p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
        <h1 className="text-4xl font-bold text-center mb-2">
          OneAI <span className="text-blue-400">2.0</span>
        </h1>

        <p className="text-center text-gray-400 mb-8">
          Log in of maak gratis een account
        </p>

        <input
          type="email"
          placeholder="E-mailadres"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mb-4 rounded-xl bg-black/30 border border-white/10 p-4 outline-none focus:border-blue-500"
        />

        <input
          type="password"
          placeholder="Wachtwoord"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full mb-5 rounded-xl bg-black/30 border border-white/10 p-4 outline-none focus:border-blue-500"
        />

        <button
          onClick={signIn}
          disabled={loading}
          className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 p-4 font-semibold disabled:opacity-50"
        >
          Inloggen
        </button>

        <button
          onClick={signUp}
          disabled={loading}
          className="w-full mt-3 rounded-xl border border-white/20 hover:bg-white/10 p-4 font-semibold disabled:opacity-50"
        >
          Account aanmaken
        </button>

        <div className="text-center text-gray-500 my-5">of</div>

        <button
          onClick={googleLogin}
          disabled={loading}
          className="w-full rounded-xl bg-white text-black hover:bg-gray-200 p-4 font-semibold disabled:opacity-50"
        >
          Verdergaan met Google
        </button>

        {message && (
          <p className="mt-5 text-center text-sm text-blue-300">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}

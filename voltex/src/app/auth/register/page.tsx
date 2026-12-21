"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="border border-zinc-800 bg-[#121212] p-8">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">VOLTEX Membership</p>
        <h1 className="mt-2 text-2xl font-bold uppercase text-white">Create Account</h1>

        {error && (
          <div className="mt-4 border border-red-900 bg-red-950/60 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {success ? (
          <div className="mt-6 space-y-4 border border-emerald-900 bg-emerald-950/40 p-4 text-sm text-emerald-200">
            <p>
              Account created. Check your email to confirm your address, or sign in directly if
              email confirmation is disabled in your Supabase settings.
            </p>
            <Link
              href="/auth/login"
              className="inline-block bg-zinc-100 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#080808]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-400">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
                placeholder="Alex Mercer"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-400">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-400">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
                placeholder="Minimum 6 characters"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-zinc-100 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] transition hover:bg-white disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Register"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-zinc-400">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-white underline hover:text-zinc-300">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

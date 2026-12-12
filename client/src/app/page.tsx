'use client';

import { useState, FormEvent } from 'react';

export default function Home() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const endpoint = isLogin ? 'login' : 'register';

      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      window.location.href = '/dashboard';
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0D0815] px-4 py-10 text-[#F5EDFF]">

      {/* Background Glow Effects */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-700/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-600/10 blur-[120px]" />

      {/* Authentication Card */}
      <div className="relative w-full max-w-md rounded-2xl border border-[#382448] bg-[#171020]/95 p-8 shadow-2xl shadow-purple-950/30 backdrop-blur-xl sm:p-10">

        {/* Branding */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-2xl font-bold shadow-lg shadow-purple-500/25">
            V
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Viral
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Lens
            </span>
          </h1>

          <p className="mt-2 text-sm text-[#A99AB8]">
            Your AI-powered document assistant
          </p>
        </div>

        {/* Login / Register Toggle */}
        <div className="mb-7 grid grid-cols-2 rounded-xl border border-[#382448] bg-[#21152E] p-1">
          <button
            type="button"
            onClick={() => {
              setIsLogin(true);
              setMessage('');
            }}
            className={`rounded-lg py-2.5 text-sm font-semibold transition-all duration-300 ${
              isLogin
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-purple-900/30'
                : 'text-[#A99AB8] hover:text-[#F5EDFF]'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setMessage('');
            }}
            className={`rounded-lg py-2.5 text-sm font-semibold transition-all duration-300 ${
              !isLogin
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-purple-900/30'
                : 'text-[#A99AB8] hover:text-[#F5EDFF]'
            }`}
          >
            Register
          </button>
        </div>

        {/* Form Heading */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>

          <p className="mt-1 text-sm text-[#A99AB8]">
            {isLogin
              ? 'Sign in to continue to your workspace.'
              : 'Get started with your AI document workspace.'}
          </p>
        </div>

        {/* Authentication Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#D8C9E5]">
              Email address
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#493258] bg-[#21152E] px-4 py-3 text-[#F5EDFF] outline-none transition placeholder:text-[#8F7D9F] focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#D8C9E5]">
              Password
            </label>

            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-[#493258] bg-[#21152E] px-4 py-3 text-[#F5EDFF] outline-none transition placeholder:text-[#8F7D9F] focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3.5 font-semibold text-white shadow-lg shadow-purple-900/30 transition duration-300 hover:-translate-y-0.5 hover:from-violet-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'Login to ViralLens'
                : 'Create account'}
          </button>
        </form>

        {/* Status Message */}
        {message && (
          <p className="mt-5 rounded-xl border border-purple-500/20 bg-purple-500/10 p-3 text-center text-sm text-purple-200">
            {message}
          </p>
        )}

        {/* Footer */}
        <div className="mt-8 border-t border-[#382448] pt-5 text-center">
          <p className="text-xs text-[#A99AB8]">
            Secure document management powered by AI
          </p>

          <p className="mt-2 text-xs text-purple-400/70">
            Intelligent documents. Smarter answers.
          </p>
        </div>
      </div>
    </main>
  );
}
"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type HealthResponse = {
  status: string;
  version?: string;
};

export default function Home() {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const checkBackend = async () => {
    setLoading(true);
    setError("");
    setHealth(null);

    try {
      if (!API_URL) {
        throw new Error("API URL is not configured");
      }

      const response = await fetch(`${API_URL}/health`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: HealthResponse = await response.json();

      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8">
        <p className="mb-3 text-sm font-medium text-cyan-400">
          NETWORK MONITORING SYSTEM
        </p>

        <h1 className="text-3xl font-bold">Network Monitoring Dashboard</h1>

        <p className="mt-3 text-slate-400">
          Enterprise Network Infrastructure Monitoring
        </p>

        <div className="mt-8 rounded-xl bg-slate-800 p-5">
          <p className="text-sm text-slate-400">Frontend version</p>

          <p className="mt-1 font-semibold">0.1.1</p>

          <p className="mt-4 text-sm text-slate-400">Backend endpoint</p>

          <p className="mt-1 break-all text-sm text-cyan-400">
            {API_URL ?? "Not configured"}
          </p>

          <p className="mt-4 text-sm text-slate-400">Backend status</p>

          <p className="mt-1 font-semibold">
            {loading
              ? "Checking..."
              : health
                ? `Connected — ${health.status}`
                : "Not checked"}
          </p>

          {health?.version && (
            <p className="mt-2 text-sm text-emerald-400">
              Backend version: {health.version}
            </p>
          )}

          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </div>

        <button
          type="button"
          onClick={checkBackend}
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold hover:bg-cyan-500 disabled:opacity-50"
        >
          {loading ? "Connecting..." : "Check Backend Connection"}
        </button>

        <p className="mt-6 text-center text-xs text-slate-500">
          Next.js · NestJS · DigitalOcean · Vercel
        </p>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { usePrediction } from "@/providers/PredictionProvider";
import { formatTimestamp, formatUsd } from "@/lib/format";

export default function ResultPage() {
  const router = useRouter();
  const { lastResult, clearLastResult } = usePrediction();

  useEffect(() => {
    if (!lastResult) {
      router.replace("/");
    }
  }, [lastResult, router]);

  if (!lastResult) {
    return null;
  }

  const isWin = lastResult.status === "won";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-slate-900/70 p-8 shadow-card">
        <p className="text-sm uppercase tracking-[0.3em] text-white/50">
          Prediction result
        </p>
        <h1 className="mt-2 text-4xl font-semibold">
          {isWin ? "WIN" : "LOSE"}
        </h1>
        <p className="mt-2 text-sm text-white/70">
          Direction {lastResult.direction} over {lastResult.durationSeconds} sec window
        </p>

        <dl className="mt-6 space-y-3 text-sm text-white/80">
          <div className="flex justify-between rounded-2xl bg-white/5 px-4 py-3">
            <dt>Entry price</dt>
            <dd>{formatUsd(lastResult.entryPrice)}</dd>
          </div>
          <div className="flex justify-between rounded-2xl bg-white/5 px-4 py-3">
            <dt>Final price</dt>
            <dd>{formatUsd(lastResult.finalPrice)}</dd>
          </div>
          <div className="flex justify-between rounded-2xl bg-white/5 px-4 py-3">
            <dt>Started</dt>
            <dd>{formatTimestamp(lastResult.startedAt)}</dd>
          </div>
          <div className="flex justify-between rounded-2xl bg-white/5 px-4 py-3">
            <dt>Ended</dt>
            <dd>{formatTimestamp(lastResult.completedAt)}</dd>
          </div>
          <div className="flex justify-between rounded-2xl bg-white/5 px-4 py-3 text-xs">
            <dt>Stake signature</dt>
            <dd className="truncate pl-4">{lastResult.stakeSignature}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              clearLastResult();
              router.push("/");
            }}
            className="flex-1 rounded-2xl bg-brand px-5 py-3 text-base font-semibold text-white"
          >
            Back to home
          </button>
          <Link
            href="/"
            className="flex-1 rounded-2xl border border-white/20 px-5 py-3 text-center text-base font-semibold text-white/80"
            onClick={clearLastResult}
          >
            Start again
          </Link>
        </div>
      </div>
    </div>
  );
}


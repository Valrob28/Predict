"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LAMPORTS_PER_SOL, SystemProgram, Transaction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

import { usePrediction, Prediction } from "@/providers/PredictionProvider";
import { usePriceFeed, fetchLatestBtcPrice } from "@/hooks/usePriceFeed";
import { formatCountdown, formatTimestamp, formatUsd } from "@/lib/format";

type Direction = "UP" | "DOWN";

const DURATIONS = [
  { label: "30 seconds", value: 30 },
  { label: "1 minute", value: 60 },
  { label: "5 minutes", value: 300 },
];

export default function Home() {
  const router = useRouter();
  const [duration, setDuration] = useState<number>(DURATIONS[0]!.value);
  const [direction, setDirection] = useState<Direction>("UP");
  const [isStarting, setIsStarting] = useState(false);
  const [actionError, setActionError] = useState<string | undefined>();
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const {
    predictions,
    activePrediction,
    startPrediction,
    completePrediction,
    lastResult,
  } = usePrediction();
  const priceFeed = usePriceFeed();

  const canStart =
    !!publicKey &&
    !!priceFeed.btcUsd &&
    !!priceFeed.solUsd &&
    !activePrediction &&
    !isStarting;

  const handleStart = useCallback(async () => {
    if (!publicKey || !priceFeed.btcUsd || !priceFeed.solUsd) {
      setActionError("Connect your wallet and wait for live prices.");
      return;
    }

    setActionError(undefined);
    setIsStarting(true);

    try {
      const usdToSol = 1 / priceFeed.solUsd;
      const lamports = Math.max(1000, Math.round(usdToSol * LAMPORTS_PER_SOL));

      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports,
        }),
      );

      const latestBlockhash = await connection.getLatestBlockhash();
      transaction.recentBlockhash = latestBlockhash.blockhash;
      transaction.feePayer = publicKey;

      const signature = await sendTransaction(transaction, connection, {
        preflightCommitment: "confirmed",
      });

      await connection.confirmTransaction(
        {
          signature,
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
        },
        "confirmed",
      );

      startPrediction({
        durationSeconds: duration,
        direction,
        entryPrice: priceFeed.btcUsd,
        stakeSignature: signature,
      });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to start prediction",
      );
    } finally {
      setIsStarting(false);
    }
  }, [
    connection,
    direction,
    duration,
    priceFeed.btcUsd,
    priceFeed.solUsd,
    publicKey,
    sendTransaction,
    startPrediction,
  ]);

  useEffect(() => {
    if (!activePrediction) {
      setTimeLeft(null);
      setIsResolving(false);
      return;
    }

    const updateCountdown = () => {
      const endAt =
        activePrediction.startedAt + activePrediction.durationSeconds * 1000;
      const diff = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setTimeLeft(diff);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [activePrediction]);

  useEffect(() => {
    if (
      !activePrediction ||
      timeLeft === null ||
      timeLeft > 0 ||
      isResolving
    ) {
      return;
    }

    setIsResolving(true);

    const resolve = async () => {
      try {
        const finalPrice = await fetchLatestBtcPrice();
        completePrediction(finalPrice);
      } catch {
        if (priceFeed.btcUsd) {
          completePrediction(priceFeed.btcUsd);
        } else {
          setActionError("Unable to resolve final price. Please try again.");
        }
      }
    };

    resolve();
  }, [
    activePrediction,
    completePrediction,
    isResolving,
    priceFeed.btcUsd,
    timeLeft,
  ]);

  useEffect(() => {
    if (lastResult) {
      router.push("/result");
    }
  }, [lastResult, router]);

  const recentPredictions = useMemo(
    () =>
      predictions
        .filter((prediction) => prediction.status !== "running")
        .slice(0, 3),
    [predictions],
  );

  return (
    <div className="min-h-dvh bg-slate-950 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-white/60">MVP</p>
            <h1 className="text-3xl font-semibold">Binary Options · Solana</h1>
            <p className="text-sm text-white/70">
              Predict BTC direction in short windows. Stake $1 on Solana Devnet.
            </p>
          </div>
          <WalletMultiButton className="!rounded-full !bg-brand !px-6 !py-3 !text-base !font-semibold" />
        </header>

        <main className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <section className="flex flex-col gap-6">
            <div className="rounded-3xl border border-white/5 bg-white/5 p-6 backdrop-blur">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-white/60">
                    BTC / USD
                  </p>
                  <p className="text-4xl font-semibold">
                    {formatUsd(priceFeed.btcUsd)}
                  </p>
                </div>
                <div className="text-right text-sm text-white/70">
                  <p>Updated</p>
                  <p>{formatTimestamp(priceFeed.updatedAt) || "loading..."}</p>
                  <button
                    type="button"
                    onClick={priceFeed.refresh}
                    className="mt-2 text-xs font-semibold text-brand hover:underline"
                  >
                    Refresh
                  </button>
                </div>
              </div>
              {priceFeed.error && (
                <p className="mt-4 text-sm text-amber-300">{priceFeed.error}</p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="col-span-2 flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                <span className="text-sm uppercase tracking-[0.25em] text-white/60">
                  Duration
                </span>
                <select
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                  className="rounded-xl border border-white/10 bg-slate-800/80 px-4 py-3 text-lg text-white focus:border-brand outline-none"
                >
                  {DURATIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      className="bg-slate-900 text-white"
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                <span className="text-sm uppercase tracking-[0.25em] text-white/60">
                  Direction
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(["UP", "DOWN"] satisfies Direction[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setDirection(value)}
                      className={`rounded-xl px-3 py-3 text-sm font-semibold transition ${
                        direction === value
                          ? value === "UP"
                            ? "bg-emerald-500 text-white"
                            : "bg-rose-500 text-white"
                          : "bg-white/5 text-white/70 hover:bg-white/10"
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/5 bg-gradient-to-br from-slate-900 to-slate-800 p-6">
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-sm text-white/60">Stake Amount</p>
                  <p className="text-2xl font-semibold">$1.00 (auto converts to SOL)</p>
                  {priceFeed.solUsd && (
                    <p className="text-sm text-white/60">
                      ≈ {(1 / priceFeed.solUsd).toFixed(4)} SOL @ {formatUsd(priceFeed.solUsd)} per SOL
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!canStart}
                  className="rounded-2xl bg-brand px-6 py-4 text-lg font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-white/20"
                >
                  {isStarting ? "Confirm in wallet..." : "Start prediction"}
                </button>
                {!publicKey && (
                  <p className="text-sm text-white/70">
                    Connect your Phantom wallet on Devnet to begin.
                  </p>
                )}
                {actionError && (
                  <p className="text-sm text-amber-300">{actionError}</p>
                )}
              </div>
            </div>

            {activePrediction ? (
              <ActivePredictionCard
                prediction={activePrediction}
                timeLeft={timeLeft ?? 0}
              />
            ) : (
              <div className="rounded-3xl border border-dashed border-white/10 p-6 text-center text-white/60">
                No live prediction. Configure your trade and press start.
              </div>
            )}
          </section>

          <aside className="flex flex-col gap-6">
            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
              <p className="text-sm uppercase tracking-[0.3em] text-white/50">
                Quick steps
              </p>
              <ol className="mt-3 space-y-3 text-sm text-white/80">
                <li>1. Connect Phantom on Solana Devnet.</li>
                <li>2. Choose duration & direction.</li>
                <li>3. Approve the $1 SOL transaction.</li>
                <li>4. Watch the timer and review the result.</li>
              </ol>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm uppercase tracking-[0.2em] text-white/50">
                  Recent results
                </p>
                <Link href="/result" className="text-xs font-semibold text-brand hover:underline">
                  View last
                </Link>
              </div>
              <div className="mt-4 space-y-4">
                {recentPredictions.length === 0 && (
                  <p className="text-sm text-white/60">No completed predictions yet.</p>
                )}
                {recentPredictions.map((prediction) => (
                  <PredictionHistoryItem key={prediction.id} prediction={prediction} />
                ))}
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}

function ActivePredictionCard({ prediction, timeLeft }: { prediction: Prediction; timeLeft: number }) {
  const endAt =
    prediction.startedAt + prediction.durationSeconds * 1000;

  return (
    <div className="rounded-3xl border border-white/10 bg-emerald-500/5 p-6">
      <p className="text-sm uppercase tracking-[0.25em] text-white/60">
        Live prediction
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-6">
        <div>
          <p className="text-sm text-white/60">Direction</p>
          <p className="text-2xl font-semibold text-white">
            {prediction.direction === "UP" ? "UP" : "DOWN"}
          </p>
        </div>
        <div>
          <p className="text-sm text-white/60">Entry</p>
          <p className="text-2xl font-semibold text-white">
            {formatUsd(prediction.entryPrice)}
          </p>
        </div>
        <div>
          <p className="text-sm text-white/60">Time left</p>
          <p className="text-2xl font-semibold text-white">
            {formatCountdown(timeLeft)}
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm text-white/70">
        Ends at {formatTimestamp(endAt)} • Devnet signature {prediction.stakeSignature.slice(0, 6)}…
      </p>
    </div>
  );
}

function PredictionHistoryItem({ prediction }: { prediction: Prediction }) {
  const isWin = prediction.status === "won";
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white">
      <div className="flex items-center justify-between">
        <p className="font-semibold">{prediction.direction}</p>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isWin ? "bg-emerald-500/30 text-emerald-200" : "bg-rose-500/30 text-rose-100"
          }`}
        >
          {isWin ? "WIN" : "LOSE"}
        </span>
      </div>
      <div className="mt-2 flex justify-between text-xs text-white/70">
        <p>Entry {formatUsd(prediction.entryPrice)}</p>
        {prediction.finalPrice && <p>Final {formatUsd(prediction.finalPrice)}</p>}
      </div>
    </div>
  );
}

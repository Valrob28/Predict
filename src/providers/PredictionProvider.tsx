"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type PredictionDirection = "UP" | "DOWN";
export type PredictionStatus = "running" | "won" | "lost";

export interface Prediction {
  id: string;
  direction: PredictionDirection;
  durationSeconds: number;
  entryPrice: number;
  finalPrice?: number;
  status: PredictionStatus;
  startedAt: number;
  completedAt?: number;
  stakeSignature: string;
}

type StartPredictionArgs = {
  durationSeconds: number;
  direction: PredictionDirection;
  entryPrice: number;
  stakeSignature: string;
};

type PredictionContextValue = {
  predictions: Prediction[];
  activePrediction?: Prediction;
  lastResult?: Prediction;
  startPrediction: (args: StartPredictionArgs) => Prediction;
  completePrediction: (finalPrice: number) => void;
  clearLastResult: () => void;
};

const STORAGE_KEY = "solana-binary-options";

const PredictionContext = createContext<PredictionContextValue | undefined>(undefined);

export function PredictionProvider({ children }: { children: ReactNode }) {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [activePrediction, setActivePrediction] = useState<Prediction | undefined>();
  const [lastResult, setLastResult] = useState<Prediction | undefined>();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          predictions?: Prediction[];
          lastResult?: Prediction;
        };

        if (parsed.predictions) {
          setPredictions(parsed.predictions);
        }

        if (parsed.lastResult) {
          setLastResult(parsed.lastResult);
        }
      }
    } catch (error) {
      console.warn("Failed to read stored predictions", error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === "undefined") {
      return;
    }

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ predictions, lastResult }),
      );
    } catch (error) {
      console.warn("Failed to persist predictions", error);
    }
  }, [predictions, lastResult, isHydrated]);

  const startPrediction = useCallback((args: StartPredictionArgs) => {
    if (activePrediction) {
      throw new Error("A prediction is already running");
    }

    const newPrediction: Prediction = {
      id: crypto.randomUUID(),
      ...args,
      startedAt: Date.now(),
      status: "running",
    };

    setPredictions((prev) => [newPrediction, ...prev]);
    setActivePrediction(newPrediction);
    return newPrediction;
  }, [activePrediction]);

  const completePrediction = useCallback((finalPrice: number) => {
    if (!activePrediction) {
      return;
    }

    const didWin =
      activePrediction.direction === "UP"
        ? finalPrice > activePrediction.entryPrice
        : finalPrice < activePrediction.entryPrice;

    const completed: Prediction = {
      ...activePrediction,
      finalPrice,
      status: didWin ? "won" : "lost",
      completedAt: Date.now(),
    };

    setPredictions((prev) =>
      prev.map((prediction) =>
        prediction.id === completed.id ? completed : prediction,
      ),
    );
    setActivePrediction(undefined);
    setLastResult(completed);
  }, [activePrediction]);

  const clearLastResult = useCallback(() => {
    setLastResult(undefined);
  }, []);

  const value = useMemo<PredictionContextValue>(
    () => ({
      predictions,
      activePrediction,
      lastResult,
      startPrediction,
      completePrediction,
      clearLastResult,
    }),
    [predictions, activePrediction, lastResult, startPrediction, completePrediction, clearLastResult],
  );

  return <PredictionContext.Provider value={value}>{children}</PredictionContext.Provider>;
}

export function usePrediction() {
  const context = useContext(PredictionContext);
  if (!context) {
    throw new Error("usePrediction must be used within PredictionProvider");
  }
  return context;
}


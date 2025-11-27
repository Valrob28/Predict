"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,solana&vs_currencies=usd";

type PriceResponse = {
  bitcoin?: { usd: number };
  solana?: { usd: number };
};

export type PriceFeedState = {
  btcUsd?: number;
  solUsd?: number;
  updatedAt?: number;
  isLoading: boolean;
  error?: string;
  refresh: () => Promise<void>;
};

async function requestPrices(): Promise<PriceResponse> {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error("Unable to fetch live prices");
  }
  return response.json();
}

export async function fetchLatestBtcPrice() {
  const data = await requestPrices();
  const btc = data.bitcoin?.usd;
  if (!btc) {
    throw new Error("BTC price unavailable");
  }
  return btc;
}

export function usePriceFeed(): PriceFeedState {
  const [state, setState] = useState<PriceFeedState>({
    isLoading: true,
    refresh: async () => {},
  });

  const loadPrices = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: undefined }));
      const data = await requestPrices();
      setState({
        btcUsd: data.bitcoin?.usd,
        solUsd: data.solana?.usd,
        updatedAt: Date.now(),
        isLoading: false,
        error: undefined,
        refresh: loadPrices,
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Price feed error",
      }));
    }
  }, []);

  useEffect(() => {
    loadPrices();
    const interval = setInterval(loadPrices, 15000);
    return () => clearInterval(interval);
  }, [loadPrices]);

  return { ...state, refresh: loadPrices };
}


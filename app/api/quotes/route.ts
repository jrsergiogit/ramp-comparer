import { NextResponse } from "next/server";

export const runtime = "nodejs";

type PaymentMethod = "card" | "bank_transfer" | "apple_pay" | "google_pay";

type Quote = {
  provider: string;
  providerId: string;

  cryptoAmountOut: number;
  fiatAmountIn: number;
  fiatCurrency: string;
  cryptoCurrency: string;
  network: string;
  paymentMethod: PaymentMethod;

  totalFeeFiat: number;
  effectiveRate: number;
  updatedAt: string;

  kyc?: "none" | "light" | "full" | "unknown";
  etaMinutes?: number;
  notes?: string[];

  buyUrl: string;

  status: "ok" | "unavailable" | "error";
  errorMessage?: string;
};

function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

async function quoteTransak(params: {
  fiat: string;
  crypto: string;
  amount: number;
  network: string;
}): Promise<Quote> {
  const { fiat, crypto, amount, network } = params;

  const url =
    `https://api.transak.com/api/v2/currencies/price?` +
    `fiatCurrency=${encodeURIComponent(fiat)}` +
    `&cryptoCurrency=${encodeURIComponent(crypto)}` +
    `&isVerificationRequired=false` +
    `&fiatAmount=${encodeURIComponent(String(amount))}` +
    `&paymentMethod=credit_debit_card` +
    `&network=${encodeURIComponent(network)}`;

  const buyUrl = `https://global.transak.com/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatAmount=${amount}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();

    const cryptoAmount = num(data?.response?.cryptoAmount);
    const fee = num(data?.response?.totalFee);

    if (!cryptoAmount) {
      return {
        provider: "Transak",
        providerId: "transak",
        status: "unavailable",
        errorMessage: "No quote returned",
        cryptoAmountOut: 0,
        fiatAmountIn: amount,
        fiatCurrency: fiat,
        cryptoCurrency: crypto,
        network,
        paymentMethod: "card",
        totalFeeFiat: 0,
        effectiveRate: 0,
        updatedAt: new Date().toISOString(),
        buyUrl,
        notes: [],
      };
    }

    return {
      provider: "Transak",
      providerId: "transak",
      status: "ok",
      cryptoAmountOut: cryptoAmount,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network,
      paymentMethod: "card",
      totalFeeFiat: fee,
      effectiveRate: cryptoAmount / amount,
      updatedAt: new Date().toISOString(),
      kyc: "unknown",
      etaMinutes: 5,
      buyUrl,
      notes: [],
    };
  } catch (e: any) {
    return {
      provider: "Transak",
      providerId: "transak",
      status: "error",
      errorMessage: e?.message || "Fetch failed",
      cryptoAmountOut: 0,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network,
      paymentMethod: "card",
      totalFeeFiat: 0,
      effectiveRate: 0,
      updatedAt: new Date().toISOString(),
      buyUrl,
      notes: [],
    };
  }
}

async function quoteRamp(params: {
  fiat: string;
  crypto: string;
  amount: number;
  network: string;
  paymentMethod: PaymentMethod;
}): Promise<Quote> {
  const { fiat, crypto, amount } = params;

  const url =
    `https://api-instant.ramp.network/api/host-api/v3/quotes?` +
    `fiatCurrency=${encodeURIComponent(fiat)}` +
    `&cryptoCurrency=${encodeURIComponent(crypto)}` +
    `&fiatValue=${encodeURIComponent(String(amount))}`;

  const buyUrl = `https://ramp.network/buy/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatValue=${amount}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();

    const cryptoAmount = num(data?.cryptoAmount);
    const fee = num(data?.fiatFee);

    if (!cryptoAmount) {
      return {
        provider: "Ramp Network",
        providerId: "ramp",
        status: "unavailable",
        errorMessage: "No quote returned",
        cryptoAmountOut: 0,
        fiatAmountIn: amount,
        fiatCurrency: fiat,
        cryptoCurrency: crypto,
        network: params.network,
        paymentMethod: params.paymentMethod,
        totalFeeFiat: 0,
        effectiveRate: 0,
        updatedAt: new Date().toISOString(),
        buyUrl,
        notes: [],
      };
    }

    return {
      provider: "Ramp Network",
      providerId: "ramp",
      status: "ok",
      cryptoAmountOut: cryptoAmount,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network: params.network,
      paymentMethod: params.paymentMethod,
      totalFeeFiat: fee,
      effectiveRate: cryptoAmount / amount,
      updatedAt: new Date().toISOString(),
      kyc: "unknown",
      etaMinutes: 5,
      buyUrl,
      notes: [],
    };
  } catch (e: any) {
    return {
      provider: "Ramp Network",
      providerId: "ramp",
      status: "error",
      errorMessage: e?.message || "Fetch failed",
      cryptoAmountOut: 0,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network: params.network,
      paymentMethod: params.paymentMethod,
      totalFeeFiat: 0,
      effectiveRate: 0,
      updatedAt: new Date().toISOString(),
      buyUrl,
      notes: [],
    };
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const fiat = (searchParams.get("fiat") || "USD").toUpperCase();
  const crypto = (searchParams.get("crypto") || "USDT").toUpperCase();
  const network = (searchParams.get("network") || "polygon").toLowerCase();
  const paymentMethod = (searchParams.get("paymentMethod") || "card") as PaymentMethod;

  const amountRaw = searchParams.get("amount") || "100";
  const amount = Math.max(1, Math.min(1_000_000, Number(amountRaw) || 100));

  const providerList = (searchParams.get("providers") || "transak,ramp")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const tasks: Promise<Quote>[] = [];
  if (providerList.includes("transak")) tasks.push(quoteTransak({ fiat, crypto, amount, network }));
  if (providerList.includes("ramp")) tasks.push(quoteRamp({ fiat, crypto, amount, network, paymentMethod }));

  const settled = await Promise.allSettled(tasks);
  const quotes = settled
    .map((s) => (s.status === "fulfilled" ? s.value : null))
    .filter(Boolean) as Quote[];

  // Best first: most crypto out
  quotes.sort((a, b) => (b.cryptoAmountOut ?? 0) - (a.cryptoAmountOut ?? 0));

  return NextResponse.json({
    ok: true,
    meta: { generatedAt: new Date().toISOString(), fiat, crypto, amount, network, paymentMethod, providers: providerList },
    quotes,
  });
}

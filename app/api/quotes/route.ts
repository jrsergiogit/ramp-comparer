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

  buyUrl: string;

  status: "ok" | "unavailable" | "error";
  errorMessage?: string;
};

function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function env(name: string, fallback = ""): string {
  return (process.env[name] || fallback).trim();
}

function utm() {
  const source = env("UTM_SOURCE", "rampcomparer");
  const medium = env("UTM_MEDIUM", "referral");
  const campaign = env("UTM_CAMPAIGN", "launch");
  return { source, medium, campaign };
}

function withUtm(url: string, extra: Record<string, string> = {}) {
  const u = new URL(url);
  const { source, medium, campaign } = utm();
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", medium);
  u.searchParams.set("utm_campaign", campaign);

  for (const [k, v] of Object.entries(extra)) {
    if (v) u.searchParams.set(k, v);
  }
  return u.toString();
}

/**
 * =========================
 * RAMP NETWORK (quote)
 * =========================
 * Uses host-api v3 quote endpoint; requires hostApiKey in header.
 */
async function quoteRamp(params: {
  fiat: string;
  crypto: string;
  amount: number;
  network: string;
  paymentMethod: PaymentMethod;
}): Promise<Quote> {
  const { fiat, crypto, amount, network, paymentMethod } = params;

  const hostApiKey = env("RAMP_HOST_API_KEY");
  const buyUrlBase = `https://ramp.network/buy/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatValue=${amount}`;
  const buyUrl = withUtm(buyUrlBase);

  if (!hostApiKey || hostApiKey.startsWith("YOUR_")) {
    return {
      provider: "Ramp Network",
      providerId: "ramp",
      status: "unavailable",
      errorMessage: "Missing RAMP_HOST_API_KEY (set it in Vercel env vars).",
      cryptoAmountOut: 0,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network,
      paymentMethod,
      totalFeeFiat: 0,
      effectiveRate: 0,
      updatedAt: new Date().toISOString(),
      buyUrl,
    };
  }

  // Ramp quote endpoint (host api)
  const quoteUrl =
    `https://api-instant.ramp.network/api/host-api/v3/onramp/quote/all?` +
    `fiatCurrency=${encodeURIComponent(fiat)}` +
    `&fiatValue=${encodeURIComponent(String(amount))}` +
    `&cryptoCurrency=${encodeURIComponent(crypto)}` +
    `&network=${encodeURIComponent(network)}`;

  try {
    const res = await fetch(quoteUrl, {
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        // Most Ramp integrations use this header key name:
        // If your dashboard requires a different header (e.g. X-Host-Api-Key), we can adjust in seconds.
        "X-Host-Api-Key": hostApiKey,
      },
    });

    const data = await res.json();

    // Ramp responses can vary by endpoint/config. We'll be defensive:
    // Try common fields:
    const cryptoAmount =
      num(data?.cryptoAmount) ||
      num(data?.amount) ||
      num(data?.data?.cryptoAmount) ||
      num(data?.data?.amount) ||
      0;

    const feeFiat =
      num(data?.fiatFee) ||
      num(data?.fee) ||
      num(data?.data?.fiatFee) ||
      num(data?.data?.fee) ||
      0;

    if (!cryptoAmount) {
      return {
        provider: "Ramp Network",
        providerId: "ramp",
        status: "unavailable",
        errorMessage: "No quote returned for this combination (or response shape differs).",
        cryptoAmountOut: 0,
        fiatAmountIn: amount,
        fiatCurrency: fiat,
        cryptoCurrency: crypto,
        network,
        paymentMethod,
        totalFeeFiat: 0,
        effectiveRate: 0,
        updatedAt: new Date().toISOString(),
        buyUrl,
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
      network,
      paymentMethod,
      totalFeeFiat: feeFiat,
      effectiveRate: cryptoAmount / amount,
      updatedAt: new Date().toISOString(),
      buyUrl,
    };
  } catch (e: any) {
    return {
      provider: "Ramp Network",
      providerId: "ramp",
      status: "error",
      errorMessage: e?.message || "Ramp fetch failed",
      cryptoAmountOut: 0,
      fiatAmountIn: amount,
      fiatCurrency: fiat,
      cryptoCurrency: crypto,
      network,
      paymentMethod,
      totalFeeFiat: 0,
      effectiveRate: 0,
      updatedAt: new Date().toISOString(),
      buyUrl,
    };
  }
}

/**
 * =========================
 * TRANSAK (quote)
 * =========================
 * Uses public price endpoint (your earlier working code). Optional api key depending on your Transak setup.
 */
async function quoteTransak(params: { fiat: string; crypto: string; amount: number; network: string }): Promise<Quote> {
  const { fiat, crypto, amount, network } = params;

  const buyUrlBase = `https://global.transak.com/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatAmount=${amount}`;
  const buyUrl = withUtm(buyUrlBase, { ref: env("TRANSAK_API_KEY") && !env("TRANSAK_API_KEY").startsWith("YOUR_") ? "" : "" });

  const url =
    `https://api.transak.com/api/v2/currencies/price?` +
    `fiatCurrency=${encodeURIComponent(fiat)}` +
    `&cryptoCurrency=${encodeURIComponent(crypto)}` +
    `&isVerificationRequired=false` +
    `&fiatAmount=${encodeURIComponent(String(amount))}` +
    `&paymentMethod=credit_debit_card` +
    `&network=${encodeURIComponent(network)}`;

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
      buyUrl,
    };
  } catch (e: any) {
    return {
      provider: "Transak",
      providerId: "transak",
      status: "error",
      errorMessage: e?.message || "Transak fetch failed",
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
    };
  }
}

/**
 * =========================
 * BANXA / MOONPAY / MERCURYO / GUARDARIAN
 * =========================
 * Start with referral links (monetize), quotes can be added once you enable their quote endpoints.
 */
function linkOnly(provider: {
  name: string;
  id: string;
  url: string;
  missingMsg?: string;
  fiat: string;
  crypto: string;
  amount: number;
  network: string;
  paymentMethod: PaymentMethod;
}): Quote {
  return {
    provider: provider.name,
    providerId: provider.id,
    status: "unavailable",
    errorMessage: provider.missingMsg || "Quotes not enabled yet (link works).",
    cryptoAmountOut: 0,
    fiatAmountIn: provider.amount,
    fiatCurrency: provider.fiat,
    cryptoCurrency: provider.crypto,
    network: provider.network,
    paymentMethod: provider.paymentMethod,
    totalFeeFiat: 0,
    effectiveRate: 0,
    updatedAt: new Date().toISOString(),
    buyUrl: provider.url,
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const fiat = (searchParams.get("fiat") || "USD").toUpperCase();
  const crypto = (searchParams.get("crypto") || "USDT").toUpperCase();
  const network = (searchParams.get("network") || "polygon").toLowerCase();
  const paymentMethod = (searchParams.get("paymentMethod") || "card") as PaymentMethod;

  const amountRaw = searchParams.get("amount") || "100";
  const amount = Math.max(1, Math.min(1_000_000, Number(amountRaw) || 100));

  const providerList = (searchParams.get("providers") || "transak,ramp,moonpay,mercuryo,banxa,guardarian")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const quotes: Quote[] = [];

  // 1) Ramp (quote if key)
  if (providerList.includes("ramp")) {
    quotes.push(await quoteRamp({ fiat, crypto, amount, network, paymentMethod }));
  }

  // 2) Transak (quote)
  if (providerList.includes("transak")) {
    quotes.push(await quoteTransak({ fiat, crypto, amount, network }));
  }

  // 3) MoonPay (link only placeholder until you enable quote API)
  if (providerList.includes("moonpay")) {
    const aff = env("MOONPAY_AFFILIATE_CODE");
    const base = `https://www.moonpay.com/buy`;
    const url = withUtm(base, {
      // placeholders - adjust once you have their exact parameters
      // Typical: apiKey / walletAddress / currencyCode / baseCurrencyAmount / etc.
      // We'll wire exact params when you send your dashboard values.
      // keep affiliate in query for now:
      affiliate: aff && !aff.startsWith("YOUR_") ? aff : "",
    });

    quotes.push(
      linkOnly({
        name: "MoonPay",
        id: "moonpay",
        url,
        missingMsg: aff && !aff.startsWith("YOUR_") ? "Quotes not enabled yet (link monetizes)." : "Set MOONPAY_AFFILIATE_CODE to monetize.",
        fiat,
        crypto,
        amount,
        network,
        paymentMethod,
      })
    );
  }

  // 4) Mercuryo (link only placeholder)
  if (providerList.includes("mercuryo")) {
    const widgetId = env("MERCURYO_WIDGET_ID");
    const ref = env("MERCURYO_REF_CODE");
    const base = `https://exchange.mercuryo.io/`;
    const url = withUtm(base, {
      widget_id: widgetId && !widgetId.startsWith("YOUR_") ? widgetId : "",
      ref: ref && !ref.startsWith("YOUR_") ? ref : "",
    });

    quotes.push(
      linkOnly({
        name: "Mercuryo",
        id: "mercuryo",
        url,
        missingMsg:
          widgetId && !widgetId.startsWith("YOUR_")
            ? "Quotes not enabled yet (link monetizes)."
            : "Set MERCURYO_WIDGET_ID (and optional MERCURYO_REF_CODE) to monetize.",
        fiat,
        crypto,
        amount,
        network,
        paymentMethod,
      })
    );
  }

  // 5) Banxa (ref link placeholder)
  if (providerList.includes("banxa")) {
    const ref = env("BANXA_REF_CODE");
    const base = `https://banxa.com/`;
    const url = withUtm(base, {
      ref: ref && !ref.startsWith("YOUR_") ? ref : "",
    });

    quotes.push(
      linkOnly({
        name: "Banxa",
        id: "banxa",
        url,
        missingMsg: ref && !ref.startsWith("YOUR_") ? "Quotes not enabled yet (ref link monetizes)." : "Set BANXA_REF_CODE to monetize.",
        fiat,
        crypto,
        amount,
        network,
        paymentMethod,
      })
    );
  }

  // 6) Guardarian (link only placeholder)
  if (providerList.includes("guardarian")) {
    const ref = env("GUARDARIAN_REF_CODE");
    const base = `https://guardarian.com/`;
    const url = withUtm(base, {
      ref: ref && !ref.startsWith("YOUR_") ? ref : "",
    });

    quotes.push(
      linkOnly({
        name: "Guardarian",
        id: "guardarian",
        url,
        missingMsg: ref && !ref.startsWith("YOUR_") ? "Quotes not enabled yet (ref link monetizes)." : "Set GUARDARIAN_REF_CODE (and API key later) to monetize.",
        fiat,
        crypto,
        amount,
        network,
        paymentMethod,
      })
    );
  }

  // Sort: ok quotes first by crypto out; then unavailable/errors at bottom
  quotes.sort((a, b) => {
    const aOk = a.status === "ok" ? 1 : 0;
    const bOk = b.status === "ok" ? 1 : 0;
    if (aOk !== bOk) return bOk - aOk;
    return (b.cryptoAmountOut || 0) - (a.cryptoAmountOut || 0);
  });

  return NextResponse.json({
    ok: true,
    meta: { generatedAt: new Date().toISOString(), fiat, crypto, amount, network, paymentMethod, providers: providerList },
    quotes,
  });
}

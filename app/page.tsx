"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";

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

  totalFeeFiat: number; // fee in fiat
  effectiveRate: number; // crypto per 1 fiat
  updatedAt: string;

  kyc?: "none" | "light" | "full" | "unknown";
  etaMinutes?: number;
  notes?: string[];

  buyUrl: string;

  status: "ok" | "unavailable" | "error";
  errorMessage?: string;
};

const FIATS = ["USD", "EUR", "GBP", "BRL", "CHF", "CAD", "AUD", "JPY", "MXN", "ARS", "COP", "CLP", "PEN"];
const CRYPTOS = ["USDT", "USDC", "ETH", "BTC", "POL"];
const NETWORKS = [
  { id: "polygon", label: "Polygon" },
  { id: "ethereum", label: "Ethereum" },
  { id: "arbitrum", label: "Arbitrum" },
  { id: "optimism", label: "Optimism" },
];

const PROVIDERS = [
  { id: "transak", name: "Transak" },
  { id: "ramp", name: "Ramp Network" },
  // Later: moonpay, banxa, mercuryo, onramper...
];

function fmtFiat(value: number, fiat: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) return `— ${fiat}`;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: fiat, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${n.toFixed(2)} ${fiat}`;
  }
}

function fmtCrypto(value: number, crypto: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) return `— ${crypto}`;
  return `${n.toFixed(6)} ${crypto}`;
}

function classPill(active: boolean): React.CSSProperties {
  return {
    padding: "10px 12px",
    borderRadius: 999,
    border: "1px solid " + (active ? "rgba(0, 255, 240, 0.45)" : "rgba(255,255,255,0.10)"),
    background: active ? "rgba(0, 255, 240, 0.08)" : "rgba(255,255,255,0.04)",
    color: active ? "#bffef8" : "rgba(255,255,255,0.82)",
    fontSize: 12,
    cursor: "pointer",
    userSelect: "none",
    whiteSpace: "nowrap",
  };
}

export default function Page() {
  const [amount, setAmount] = useState<number>(100);
  const [fiat, setFiat] = useState<string>("USD");
  const [crypto, setCrypto] = useState<string>("USDT");
  const [network, setNetwork] = useState<string>("polygon");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [selectedProviders, setSelectedProviders] = useState<string[]>(PROVIDERS.map((p) => p.id));

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canCompare = useMemo(() => {
    if (!amount || amount < 1) return false;
    if (!fiat || !crypto) return false;
    if (selectedProviders.length === 0) return false;
    return true;
  }, [amount, fiat, crypto, selectedProviders.length]);

  const okQuotes = useMemo(() => quotes.filter((q) => q.status === "ok"), [quotes]);
  const best = useMemo(() => okQuotes[0] || null, [okQuotes]);

  function toggleProvider(id: string) {
    setSelectedProviders((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function fetchQuotes() {
    setErrorMsg(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        amount: String(amount),
        fiat,
        crypto,
        network,
        paymentMethod,
        providers: selectedProviders.join(","),
      });

      const res = await fetch(`/api/quotes?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();

      if (!res.ok || !data?.ok) throw new Error(data?.error || "Failed to load quotes");

      const incoming: Quote[] = Array.isArray(data?.quotes) ? data.quotes : [];
      setQuotes(incoming);
      setLastUpdated(new Date().toLocaleString());
    } catch (e: any) {
      setQuotes([]);
      setErrorMsg(e?.message || "Failed to load quotes.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.page}>
      <div style={S.bgGlow} />
      <div style={S.container}>
        {/* Header */}
        <header style={S.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Image
              src="/brand/logo-256.png"
              alt="Ramp Comparer"
              width={44}
              height={44}
              priority
              style={{ borderRadius: 12 }}
            />
            <div>
              <div style={S.kicker}>THE TRIVAGO OF RAMPS</div>
              <h1 style={S.h1}>Ramp Comparer</h1>
              <p style={S.sub}>
                Compare providers by <b>net crypto received</b>, fees, and effective rate — then open the best checkout.
              </p>
            </div>
          </div>

          <div style={S.badges}>
            <span style={S.badge}>Global</span>
            <span style={S.badge}>Affiliate-ready</span>
            <span style={S.badgeMuted}>Real-time</span>
          </div>
        </header>

        {/* Controls Panel */}
        <section style={S.panel}>
          <div style={S.grid}>
            <div style={S.field}>
              <label style={S.label}>Amount</label>
              <div style={S.inputRow}>
                <input
                  value={amount}
                  onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
                  type="number"
                  min={1}
                  step={1}
                  style={S.input}
                />
                <select value={fiat} onChange={(e) => setFiat(e.target.value)} style={S.selectNarrow}>
                  {FIATS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div style={S.hint}>Try 100, 250, 1000 to simulate real checkout sizes.</div>
            </div>

            <div style={S.field}>
              <label style={S.label}>Receive</label>
              <select value={crypto} onChange={(e) => setCrypto(e.target.value)} style={S.selectFull}>
                {CRYPTOS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div style={S.hint}>You can add SOL / AVAX later.</div>
            </div>

            <div style={S.field}>
              <label style={S.label}>Network</label>
              <select value={network} onChange={(e) => setNetwork(e.target.value)} style={S.selectFull}>
                {NETWORKS.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
              <div style={S.hint}>Some providers vary fees by network.</div>
            </div>

            <div style={S.field}>
              <label style={S.label}>Payment</label>
              <div style={S.pills}>
                {(["card", "bank_transfer", "apple_pay", "google_pay"] as PaymentMethod[]).map((m) => (
                  <div key={m} style={classPill(paymentMethod === m)} onClick={() => setPaymentMethod(m)}>
                    {m === "card" ? "Card" : m === "bank_transfer" ? "Bank" : m === "apple_pay" ? "Apple Pay" : "Google Pay"}
                  </div>
                ))}
              </div>
              <div style={S.hint}>If unsupported, a provider may show “Unavailable”.</div>
            </div>
          </div>

          <div style={S.providersRow}>
            <div style={S.providersLeft}>
              <div style={S.labelSmall}>Providers</div>
              <div style={S.pillsWrap}>
                {PROVIDERS.map((p) => (
                  <div key={p.id} style={classPill(selectedProviders.includes(p.id))} onClick={() => toggleProvider(p.id)}>
                    {p.name}
                  </div>
                ))}
              </div>
            </div>

            <div style={S.actions}>
              <button
                onClick={fetchQuotes}
                disabled={!canCompare || loading}
                style={{
                  ...S.cta,
                  opacity: !canCompare || loading ? 0.6 : 1,
                  cursor: !canCompare || loading ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "Comparing..." : "Compare rates"}
              </button>
              <div style={S.meta}>{lastUpdated ? `Updated: ${lastUpdated}` : "Ready to compare"}</div>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div style={S.alert}>
            <strong>Error:</strong> {errorMsg}
          </div>
        )}

        {/* Results */}
        <section style={{ marginTop: 18 }}>
          {loading ? (
            <div style={S.skeletonGrid}>
              {[1, 2, 3].map((i) => (
                <div key={i} style={S.skeletonCard} />
              ))}
            </div>
          ) : quotes.length === 0 ? (
            <div style={S.empty}>
              <div style={S.emptyTitle}>No results yet</div>
              <div style={S.emptyText}>
                Pick an amount, currency and providers — then click <b>Compare rates</b>.
              </div>
            </div>
          ) : (
            <>
              {best && (
                <div style={S.bestBanner}>
                  <div>
                    <div style={S.bestTitle}>Best deal right now</div>
                    <div style={S.bestValue}>
                      {best.provider} · {fmtCrypto(best.cryptoAmountOut, best.cryptoCurrency)}
                    </div>
                    <div style={S.bestSub}>
                      Fee: {fmtFiat(best.totalFeeFiat, best.fiatCurrency)} · Rate:{" "}
                      {best.effectiveRate.toFixed(6)} {best.cryptoCurrency}/{best.fiatCurrency}
                    </div>
                  </div>
                  <a href={best.buyUrl} target="_blank" rel="noreferrer" style={S.bestCta}>
                    Go to checkout →
                  </a>
                </div>
              )}

              <div style={S.cardsGrid}>
                {quotes.map((q) => (
                  <QuoteCard key={`${q.providerId}-${q.provider}`} q={q} />
                ))}
              </div>
            </>
          )}
        </section>

        <footer style={S.footer}>
          <div style={S.footerNote}>
            * Quotes vary by country, KYC, payment rails and market conditions. This tool shows estimates at request time.
          </div>
        </footer>
      </div>
    </div>
  );
}

function QuoteCard({ q }: { q: Quote }) {
  const border =
    q.status === "ok"
      ? "rgba(0,255,240,0.35)"
      : q.status === "unavailable"
      ? "rgba(255,255,255,0.10)"
      : "rgba(255,90,90,0.25)";

  return (
    <div style={{ ...S.card, borderColor: border }}>
      <div style={S.cardTop}>
        <div style={S.brand}>
          <div style={S.brandIcon}>{q.provider.slice(0, 1)}</div>
          <div>
            <div style={S.brandName}>{q.provider}</div>
            <div style={S.brandSub}>
              {q.status === "ok" ? "Available" : q.status === "unavailable" ? "Unavailable" : "Error"}
            </div>
          </div>
        </div>

        <div style={S.tag}>
          {q.paymentMethod === "card"
            ? "Card"
            : q.paymentMethod === "bank_transfer"
            ? "Bank"
            : q.paymentMethod === "apple_pay"
            ? "Apple Pay"
            : "Google Pay"}
        </div>
      </div>

      {q.status === "ok" ? (
        <>
          <div style={S.big}>
            {q.cryptoAmountOut.toFixed(6)} <span style={S.bigUnit}>{q.cryptoCurrency}</span>
          </div>

          <div style={S.metrics}>
            <div style={S.metric}>
              <div style={S.metricLabel}>Fee</div>
              <div style={S.metricValue}>{fmtFiat(q.totalFeeFiat, q.fiatCurrency)}</div>
            </div>
            <div style={S.metric}>
              <div style={S.metricLabel}>Rate</div>
              <div style={S.metricValue}>
                {q.effectiveRate.toFixed(6)} {q.cryptoCurrency}/{q.fiatCurrency}
              </div>
            </div>
            <div style={S.metric}>
              <div style={S.metricLabel}>Network</div>
              <div style={S.metricValue}>{q.network}</div>
            </div>
          </div>

          <div style={S.cardActions}>
            <a href={q.buyUrl} target="_blank" rel="noreferrer" style={S.linkBtn}>
              Checkout →
            </a>
            <button
              style={S.ghostBtn}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(q.buyUrl);
                  alert("Link copied!");
                } catch {
                  alert("Could not copy.");
                }
              }}
            >
              Copy link
            </button>
          </div>
        </>
      ) : (
        <div style={S.cardError}>{q.errorMessage || "No quote returned for this combination."}</div>
      )}
    </div>
  );
}

const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#05060a",
    color: "white",
    position: "relative",
    overflow: "hidden",
  },
  bgGlow: {
    position: "absolute",
    inset: -200,
    background:
      "radial-gradient(circle at 20% 10%, rgba(0,112,243,0.35), transparent 40%), radial-gradient(circle at 80% 20%, rgba(0,255,240,0.22), transparent 45%), radial-gradient(circle at 40% 90%, rgba(0,255,120,0.18), transparent 45%)",
    filter: "blur(30px)",
    pointerEvents: "none",
  },
  container: {
    position: "relative",
    maxWidth: 1100,
    margin: "0 auto",
    padding: "34px 18px 60px",
  },
  header: {
    display: "flex",
    gap: 18,
    alignItems: "flex-end",
    justifyContent: "space-between",
    flexWrap: "wrap",
    marginBottom: 18,
  },
  kicker: { fontSize: 12, letterSpacing: 1.6, opacity: 0.75 },
  h1: { margin: "6px 0 8px", fontSize: 34, lineHeight: 1.05 },
  sub: { margin: 0, opacity: 0.78, maxWidth: 640 },
  badges: { display: "flex", gap: 10, flexWrap: "wrap" },
  badge: {
    fontSize: 12,
    padding: "8px 12px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.05)",
  },
  badgeMuted: {
    fontSize: 12,
    padding: "8px 12px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    opacity: 0.75,
  },

  panel: {
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.04)",
    backdropFilter: "blur(10px)",
    padding: 18,
  },

  // ✅ RESPONSIVE GRID (fix bagunça)
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: 14,
  },

  field: { minWidth: 220 },
  label: { fontSize: 12, opacity: 0.75, marginBottom: 8, display: "block" },
  labelSmall: { fontSize: 12, opacity: 0.75, marginBottom: 8 },
  inputRow: { display: "flex", gap: 10 },
  input: {
    flex: 1,
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(0,0,0,0.35)",
    color: "white",
    fontSize: 16,
    outline: "none",
  },
  selectNarrow: {
    width: 110,
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(0,0,0,0.35)",
    color: "white",
    outline: "none",
  },
  selectFull: {
    width: "100%",
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(0,0,0,0.35)",
    color: "white",
    outline: "none",
  },
  hint: { marginTop: 8, fontSize: 12, opacity: 0.6 },
  pills: { display: "flex", gap: 10, flexWrap: "wrap" },
  pillsWrap: { display: "flex", gap: 10, flexWrap: "wrap" },

  providersRow: {
    marginTop: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    flexWrap: "wrap",
  },
  providersLeft: { minWidth: 320 },
  actions: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
  cta: {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(0,255,240,0.40)",
    background: "linear-gradient(135deg, rgba(0,112,243,0.65), rgba(0,255,240,0.25))",
    color: "white",
    fontWeight: 800,
  },
  meta: { fontSize: 12, opacity: 0.65 },

  alert: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    border: "1px solid rgba(255,90,90,0.35)",
    background: "rgba(255,90,90,0.10)",
  },

  empty: {
    marginTop: 18,
    padding: 22,
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
  },
  emptyTitle: { fontSize: 16, fontWeight: 800, marginBottom: 6 },
  emptyText: { opacity: 0.75 },

  bestBanner: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 18,
    border: "1px solid rgba(0,255,240,0.30)",
    background: "rgba(0,255,240,0.06)",
    marginBottom: 14,
    flexWrap: "wrap",
  },
  bestTitle: { fontSize: 12, opacity: 0.75, letterSpacing: 1.1 },
  bestValue: { fontSize: 18, fontWeight: 900, marginTop: 4 },
  bestSub: { fontSize: 12, opacity: 0.7, marginTop: 4 },
  bestCta: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(0,112,243,0.45)",
    background: "rgba(0,112,243,0.20)",
    color: "white",
    textDecoration: "none",
    fontWeight: 900,
  },

  // ✅ RESPONSIVE CARDS (fix bagunça)
  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 12,
  },

  card: {
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
    padding: 16,
  },
  cardTop: { display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" },
  brand: { display: "flex", gap: 10, alignItems: "center" },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, rgba(0,112,243,0.55), rgba(0,255,240,0.20))",
    border: "1px solid rgba(255,255,255,0.10)",
    fontWeight: 900,
  },
  brandName: { fontWeight: 900 },
  brandSub: { fontSize: 12, opacity: 0.65 },
  tag: {
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.25)",
    opacity: 0.9,
    whiteSpace: "nowrap",
  },

  big: { marginTop: 14, fontSize: 22, fontWeight: 900 },
  bigUnit: { fontSize: 12, opacity: 0.75, marginLeft: 6 },

  metrics: { marginTop: 12, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 },
  metric: {
    padding: 10,
    borderRadius: 14,
    background: "rgba(0,0,0,0.25)",
    border: "1px solid rgba(255,255,255,0.08)",
  },
  metricLabel: { fontSize: 12, opacity: 0.65 },
  metricValue: { marginTop: 4, fontSize: 12, fontWeight: 800 },

  cardActions: { marginTop: 14, display: "flex", gap: 10 },
  linkBtn: {
    flex: 1,
    textAlign: "center",
    padding: "10px 12px",
    borderRadius: 14,
    background: "rgba(0,255,240,0.10)",
    border: "1px solid rgba(0,255,240,0.25)",
    color: "white",
    textDecoration: "none",
    fontWeight: 900,
  },
  ghostBtn: {
    padding: "10px 12px",
    borderRadius: 14,
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "rgba(255,255,255,0.85)",
    cursor: "pointer",
    fontWeight: 800,
  },
  cardError: {
    marginTop: 12,
    fontSize: 12,
    opacity: 0.75,
    padding: 12,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.20)",
  },

  skeletonGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginTop: 18 },
  skeletonCard: {
    height: 190,
    borderRadius: 18,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.07)",
  },

  footer: { marginTop: 26, opacity: 0.7 },
  footerNote: { fontSize: 12 },
};

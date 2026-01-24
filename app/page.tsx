"use client";

import React, { useMemo, useState } from "react";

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

function fmtMoney(n: number, cur: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: cur }).format(n);
  } catch {
    return `${n.toFixed(2)} ${cur}`;
  }
}

function fmtNum(n: number, digits = 6) {
  if (!Number.isFinite(n)) return "—";
  const d = Math.max(2, Math.min(8, digits));
  return n.toLocaleString(undefined, { maximumFractionDigits: d });
}

function IconCheck() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M16.7 6.3 8.6 14.4 3.3 9.1"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M8 5h7v7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 5 5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 2.5 16 5v6c0 4-2.6 6.6-6 7.5C6.6 17.6 4 15 4 11V5l6-2.5Z"
        stroke="currentColor"
        strokeWidth="2.0"
        strokeLinejoin="round"
      />
      <path d="M7.3 10.2 9.2 12l3.7-4" stroke="currentColor" strokeWidth="2.0" strokeLinecap="round" />
    </svg>
  );
}

export default function Page() {
  const [amount, setAmount] = useState<number>(100);
  const [fiat, setFiat] = useState<string>("USD");
  const [crypto, setCrypto] = useState<string>("USDT");
  const [network, setNetwork] = useState<string>("polygon");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");

  const [providers, setProviders] = useState<Record<string, boolean>>({
    ramp: true,
    transak: true,
    moonpay: true,
    mercuryo: true,
    banxa: true,
    guardarian: true,
  });

  const [loading, setLoading] = useState(false);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [error, setError] = useState<string>("");

  const providerIdsSelected = useMemo(() => {
    return Object.entries(providers)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(",");
  }, [providers]);

  const bestOk = useMemo(() => quotes.find((q) => q.status === "ok"), [quotes]);

  async function compare() {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({
        amount: String(amount || 0),
        fiat,
        crypto,
        network,
        paymentMethod,
        providers: providerIdsSelected,
      });

      const res = await fetch(`/api/quotes?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!data?.quotes) throw new Error("Invalid response");

      setQuotes(data.quotes as Quote[]);
    } catch (e: any) {
      setError(e?.message || "Failed to compare quotes");
      setQuotes([]);
    } finally {
      setLoading(false);
    }
  }

  function toggleProvider(id: string) {
    setProviders((p) => ({ ...p, [id]: !p[id] }));
  }

  return (
    <>
      {/* HEADER */}
      <header style={{ position: "sticky", top: 0, zIndex: 50, backdropFilter: "blur(10px)", background: "rgba(5,7,11,.65)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
        <div className="container" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0" }}>
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="/brand/logo.png" alt="Ramp Comparer" style={{ width: 44, height: 44, borderRadius: 12 }} />
            <div style={{ lineHeight: 1.1 }}>
              <div style={{ fontWeight: 800, letterSpacing: "-0.01em" }}>Ramp Comparer</div>
              <div className="muted" style={{ fontSize: 12 }}>The Trivago of ramps</div>
            </div>
          </a>

          <nav style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <a className="btn btnGhost" href="#compare">Compare</a>
            <a className="btn btnGhost" href="#how">How it works</a>
            <a className="btn btnGhost" href="#faq">FAQ</a>
            <a className="btn btnPrimary" href="#compare">
              Compare now <IconArrow />
            </a>
          </nav>
        </div>
        <div className="glowLine" />
      </header>

      {/* HERO */}
      <main>
        <section style={{ padding: "54px 0 18px" }}>
          <div className="container">
            <div className="pill">
              <IconShield />
              Non-custodial • No funds held • Compare in seconds
            </div>

            <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1.2fr .8fr", gap: 18, alignItems: "start" }}>
              <div>
                <h1 className="h1">Compare fiat-to-crypto ramps.</h1>
                <p className="muted" style={{ fontSize: 16, lineHeight: 1.65, marginTop: 14, maxWidth: 720 }}>
                  Enter an amount and pick your currencies — we rank providers by <b>estimated crypto received</b>, fees and effective rate.
                  Then you continue safely on the provider’s checkout.
                </p>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
                  <span className="badge"><IconCheck /> Transparent ranking</span>
                  <span className="badge"><IconCheck /> Fee & rate breakdown</span>
                  <span className="badge"><IconCheck /> One-click checkout</span>
                </div>
              </div>

              <div className="card">
                <div className="cardInner">
                  <div className="h2">How Ramp Comparer helps</div>
                  <div className="small">
                    Ramp Comparer gives you a clear overview of fees, rates and estimated outcomes across providers.
                  </div>
                  <div className="hr" />
                  <div className="small">
                    <b>Note:</b> Identity verification may be required by the provider depending on country/payment method. Ramp Comparer never stores your payment data.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COMPARE WIDGET */}
        <section id="compare" style={{ padding: "22px 0 54px" }}>
          <div className="container">
            <div className="card">
              <div className="cardInner" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>Compare rates</div>
                    <div className="muted" style={{ fontSize: 13 }}>Choose inputs, pick providers, and rank by net crypto received.</div>
                  </div>
                  <button className="btn btnPrimary" onClick={compare} disabled={loading} style={{ minWidth: 170 }}>
                    {loading ? "Comparing..." : "Compare now"} <IconArrow />
                  </button>
                </div>

                <div className="hr" />

                <div className="grid3">
                  <div className="field">
                    <div className="label">Amount</div>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      placeholder="100"
                    />
                  </div>

                  <div className="field">
                    <div className="label">Fiat currency</div>
                    <select className="select" value={fiat} onChange={(e) => setFiat(e.target.value.toUpperCase())}>
                      {["USD","EUR","GBP","BRL","CHF","MXN","ARS","COP","CLP","PEN","JPY","AUD","CAD","SGD"].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <div className="label">Crypto</div>
                    <select className="select" value={crypto} onChange={(e) => setCrypto(e.target.value.toUpperCase())}>
                      {["USDT","USDC","ETH","BTC","SOL","POL","MATIC"].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ height: 14 }} />

                <div className="grid3">
                  <div className="field">
                    <div className="label">Network</div>
                    <select className="select" value={network} onChange={(e) => setNetwork(e.target.value.toLowerCase())}>
                      {["polygon","ethereum","arbitrum","optimism","base","bsc","solana"].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <div className="label">Payment method</div>
                    <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                      <option value="card">Card</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="apple_pay">Apple Pay</option>
                      <option value="google_pay">Google Pay</option>
                    </select>
                  </div>

                  <div className="field">
                    <div className="label">Providers</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {[
                        { id: "transak", name: "Transak" },
                        { id: "ramp", name: "Ramp" },
                        { id: "moonpay", name: "MoonPay" },
                        { id: "mercuryo", name: "Mercuryo" },
                        { id: "banxa", name: "Banxa" },
                        { id: "guardarian", name: "Guardarian" },
                      ].map((p) => {
                        const on = providers[p.id];
                        return (
                          <button
                            key={p.id}
                            className="btn"
                            onClick={() => toggleProvider(p.id)}
                            style={{
                              padding: "10px 12px",
                              background: on ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.05)",
                              borderColor: on ? "rgba(124,92,255,.40)" : "rgba(255,255,255,.12)",
                            }}
                          >
                            <span style={{
                              width: 10, height: 10, borderRadius: 999,
                              background: on ? "linear-gradient(90deg, rgba(124,92,255,.9), rgba(74,163,255,.9))" : "rgba(255,255,255,.18)"
                            }} />
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {error ? (
                  <div style={{ marginTop: 14 }} className="card">
                    <div className="cardInner">
                      <div style={{ color: "var(--danger)", fontWeight: 700 }}>Error</div>
                      <div className="small">{error}</div>
                    </div>
                  </div>
                ) : null}

                <div style={{ marginTop: 16 }} className="small">
                  Quotes are estimates and may change during checkout due to compliance, liquidity, payment rails, or provider fees.
                </div>
              </div>
            </div>

            {/* RESULTS */}
            <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
              {!loading && quotes.length === 0 ? (
                <div className="card">
                  <div className="cardInner">
                    <div style={{ fontWeight: 800 }}>No results yet</div>
                    <div className="small">Choose an amount, currencies and providers — then click <b>Compare now</b>.</div>
                  </div>
                </div>
              ) : null}

              {bestOk ? (
                <div className="card" style={{ borderColor: "rgba(32,211,139,.35)", background: "linear-gradient(180deg, rgba(32,211,139,.10), rgba(255,255,255,.05))" }}>
                  <div className="cardInner" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                    <div>
                      <div className="badge badgeStrong">Best deal right now</div>
                      <div style={{ fontWeight: 900, fontSize: 20, marginTop: 8 }}>
                        {bestOk.provider} — {fmtNum(bestOk.cryptoAmountOut, 6)} {crypto}
                      </div>
                      <div className="small">
                        Fee: {fmtMoney(bestOk.totalFeeFiat, fiat)} • Effective rate: {fmtNum(bestOk.effectiveRate, 8)} {crypto}/{fiat}
                      </div>
                    </div>
                    <a className="btn btnPrimary" href={bestOk.buyUrl} target="_blank" rel="noreferrer">
                      Go to checkout <IconArrow />
                    </a>
                  </div>
                </div>
              ) : null}

              {quotes.map((q, i) => {
                const isBest = bestOk && q.providerId === bestOk.providerId && q.status === "ok";
                return (
                  <div key={`${q.providerId}-${i}`} className="card" style={{ borderColor: isBest ? "rgba(32,211,139,.35)" : "rgba(255,255,255,.10)" }}>
                    <div className="cardInner" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 14, alignItems: "center" }}>
                      <div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <div style={{ fontWeight: 900, fontSize: 16 }}>{q.provider}</div>
                          {isBest ? <span className="badge badgeStrong">Best</span> : null}
                          <span className="badge">{q.paymentMethod}</span>
                          <span className="badge">{q.network}</span>
                          {q.status !== "ok" ? (
                            <span className="badge" style={{ borderColor: "rgba(255,204,102,.35)", background: "rgba(255,204,102,.10)", color: "rgba(255,235,200,.95)" }}>
                              {q.status === "unavailable" ? "Unavailable (setup needed)" : "Error"}
                            </span>
                          ) : null}
                        </div>

                        <div style={{ marginTop: 8, display: "flex", gap: 16, flexWrap: "wrap" }}>
                          <div>
                            <div className="label">Estimated received</div>
                            <div style={{ fontWeight: 900, fontSize: 18, background: "linear-gradient(90deg, rgba(124,92,255,.95), rgba(74,163,255,.95))", WebkitBackgroundClip: "text", color: "transparent" }}>
                              {q.status === "ok" ? `${fmtNum(q.cryptoAmountOut, 6)} ${q.cryptoCurrency}` : "—"}
                            </div>
                          </div>

                          <div>
                            <div className="label">Fee</div>
                            <div style={{ fontWeight: 800 }}>
                              {q.status === "ok" ? fmtMoney(q.totalFeeFiat, q.fiatCurrency) : "—"}
                            </div>
                          </div>

                          <div>
                            <div className="label">Effective rate</div>
                            <div style={{ fontWeight: 800 }}>
                              {q.status === "ok" ? `${fmtNum(q.effectiveRate, 8)} ${q.cryptoCurrency}/${q.fiatCurrency}` : "—"}
                            </div>
                          </div>
                        </div>

                        {q.status !== "ok" && q.errorMessage ? (
                          <div className="small" style={{ marginTop: 8 }}>
                            <b>Note:</b> {q.errorMessage}
                          </div>
                        ) : null}

                        <div className="small" style={{ marginTop: 8 }}>
                          Last updated: {new Date(q.updatedAt).toLocaleString()}
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 190 }}>
                        <a className="btn btnPrimary" href={q.buyUrl} target="_blank" rel="noreferrer">
                          Checkout <IconArrow />
                        </a>
                        <button className="btn" onClick={compare} disabled={loading} style={{ justifyContent: "center" }}>
                          Refresh quotes
                        </button>
                        <div className="small" style={{ textAlign: "center" }}>
                          We never custody funds. You’ll complete the purchase on the provider’s domain.
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

{/* HOW IT WORKS */}
<section id="how" style={{ padding: "0 0 54px" }}>
  <div className="container">

    {/* Title */}
    <div style={{ marginBottom: 22, maxWidth: 720 }}>
      <h2 className="h2">How it works</h2>
      <p className="muted" style={{ fontSize: 15, lineHeight: 1.6, marginTop: 6 }}>
        Ramp Comparer never processes payments. You always complete the transaction
        directly on the selected provider’s checkout.
      </p>
    </div>

    {/* Steps */}
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
      {[
        { t: "1) Set your inputs", d: "Choose fiat, crypto, amount, network and payment method." },
        { t: "2) Compare providers", d: "We normalize quotes and rank by estimated net received." },
        { t: "3) Checkout safely", d: "Click through to the provider checkout — no custody, no storage of card data." },
      ].map((x) => (
        <div key={x.t} className="card">
          <div className="cardInner">
            <div style={{ fontWeight: 900 }}>{x.t}</div>
            <div className="small" style={{ marginTop: 8 }}>{x.d}</div>
          </div>
        </div>
      ))}
    </div>
  </div>
</section>


        {/* FAQ / DISCLAIMER */}
        <section id="faq" style={{ padding: "0 0 70px" }}>
          <div className="container">
            <div className="card">
              <div className="cardInner" style={{ padding: 22 }}>
                <div className="h2">Disclaimers & safety</div>
                <div className="hr" />

                <div className="small">
                  <b>Non-custodial:</b> Ramp Comparer does not custody funds and does not process payments. Purchases happen on the provider’s checkout.
                  <br /><br />
                  <b>Quotes are estimates:</b> Final amounts may change due to compliance checks, liquidity, payment rails, spreads, or provider fees shown at checkout.
                  <br /><br />
                  <b>Verification:</b> Some providers may require identity verification depending on your country and payment method. Ramp Comparer does not perform KYC.
                  <br /><br />
                  <b>Tracking / commission:</b> Some outbound links include partner/ref parameters to track referrals and enable commission. This does not change your price in most cases, but may vary by provider.
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER (WordPress-like) */}
      <footer style={{ borderTop: "1px solid rgba(255,255,255,.08)", background: "rgba(0,0,0,.20)" }}>
        <div className="container" style={{ padding: "26px 0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr .8fr", gap: 18, alignItems: "start" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <img src="/brand/logo.png" alt="Ramp Comparer" style={{ width: 40, height: 40, borderRadius: 12 }} />
              <div>
                <div style={{ fontWeight: 900 }}>Ramp Comparer</div>
                <div className="small">Compare ramps • Find best net received • Continue to checkout safely</div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
              <a className="btn" href="#compare">Compare</a>
              <a className="btn" href="#how">How it works</a>
              <a className="btn" href="#faq">Disclaimers</a>
            </div>
          </div>

          <div className="hr" />

          <div className="small" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span>© {new Date().getFullYear()} Ramp Comparer. All rights reserved.</span>
            <span className="muted">Built for speed • Designed for trust</span>
          </div>
        </div>
      </footer>
    </>
  );
}
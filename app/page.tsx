"use client";
import { useState } from 'react';

export default function RampComparer() {
  const [amount, setAmount] = useState(100);
  const [fiat, setFiat] = useState('USD');
  const [crypto, setCrypto] = useState('USDT');
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchQuotes = async () => {
    setLoading(true);
    const results = [];
    try {
      // Chamada para Transak
      const res = await fetch(`https://api.transak.com/api/v2/currencies/price?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&isVerificationRequired=false&fiatAmount=${amount}&paymentMethod=credit_debit_card&network=polygon`);
      const data = await res.json();
      if (data.response) {
        results.push({
          provider: 'Transak',
          amountOut: data.response.cryptoAmount,
          fee: data.response.totalFee,
          link: `https://global.transak.com/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatAmount=${amount}`
        });
      }
    } catch (e) { console.error(e); }
    setQuotes(results.sort((a, b) => b.amountOut - a.amountOut));
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-blue-400 to-green-400 bg-clip-text text-transparent">
          Ramp Comparer
        </h1>
        
        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800 mb-6">
          <div className="space-y-4">
            <input 
              type="number" 
              value={amount} 
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-black border border-gray-700 p-3 rounded-xl text-xl font-bold"
              placeholder="Amount to spend"
            />
            <div className="flex gap-4">
              <select value={fiat} onChange={(e) => setFiat(e.target.value)} className="flex-1 bg-black border border-gray-700 p-3 rounded-xl">
                <option>USD</option><option>EUR</option><option>GBP</option><option>BRL</option>
              </select>
              <select value={crypto} onChange={(e) => setCrypto(e.target.value)} className="flex-1 bg-black border border-gray-700 p-3 rounded-xl">
                <option>USDT</option><option>BTC</option><option>ETH</option>
              </select>
            </div>
            <button onClick={fetchQuotes} className="w-full bg-blue-600 py-4 rounded-xl font-bold hover:bg-blue-700 transition-all">
              {loading ? 'Comparing...' : 'Find Best Rates'}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {quotes.map((q, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 p-4 rounded-xl flex justify-between items-center">
              <div>
                <span className="font-bold text-lg">{q.provider}</span>
                <p className="text-xs text-gray-400 font-mono">Total Fee: {q.fee} {fiat}</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-green-400">{Number(q.amountOut).toFixed(4)} {crypto}</p>
                <a href={q.link} target="_blank" className="inline-block bg-white text-black px-4 py-1 rounded-lg text-sm font-bold mt-1">Buy</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
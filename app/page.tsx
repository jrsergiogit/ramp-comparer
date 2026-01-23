"use client";
import { useState } from 'react';

export default function RampComparer() {
  const [amount, setAmount] = useState<number>(100);
  const [fiat, setFiat] = useState('USD');
  const [crypto, setCrypto] = useState('USDT');
  const [quotes, setQuotes] = useState<any[]>([]); 
  const [loading, setLoading] = useState(false);

  const fetchQuotes = async () => {
    setLoading(true);
    const results = [];
    try {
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

    try {
      const res = await fetch(`https://api-instant.ramp.network/api/host-api/v3/quotes?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatValue=${amount}`);
      const data = await res.json();
      if (data.cryptoAmount) {
        results.push({
          provider: 'Ramp Network',
          amountOut: data.cryptoAmount,
          fee: data.fiatFee,
          link: `https://ramp.network/buy/?fiatCurrency=${fiat}&cryptoCurrency=${crypto}&fiatValue=${amount}`
        });
      }
    } catch (e) { console.error(e); }

    setQuotes(results.sort((a, b) => Number(b.amountOut) - Number(a.amountOut)));
    setLoading(false);
  };

  return (
    <div style={{ backgroundColor: '#000', color: '#fff', minHeight: '100vh', padding: '40px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h1 style={{ textAlign: 'center', fontSize: '32px', marginBottom: '10px' }}>Ramp Comparer</h1>
        <p style={{ textAlign: 'center', color: '#666', marginBottom: '30px' }}>Global Fiat-to-Crypto Comparison</p>
        
        <div style={{ backgroundColor: '#111', padding: '25px', borderRadius: '15px', border: '1px solid #333' }}>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '12px', color: '#888' }}>AMOUNT ({fiat})</label>
            <input 
              type="number" 
              value={amount} 
              onChange={(e) => setAmount(Number(e.target.value))}
              style={{ width: '100%', padding: '12px', background: '#000', color: '#fff', border: '1px solid #444', borderRadius: '8px', fontSize: '18px' }}
            />
          </div>
          <button 
            onClick={fetchQuotes}
            style={{ width: '100%', padding: '15px', backgroundColor: '#0070f3', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            {loading ? 'COMPARING...' : 'FIND BEST RATES'}
          </button>
        </div>

        <div style={{ marginTop: '20px' }}>
          {quotes.map((q, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '20px', background: '#111', borderRadius: '12px', marginBottom: '10px', border: '1px solid #333' }}>
              <div>
                <strong>{q.provider}</strong>
                <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#666' }}>Fee: {q.fee} {fiat}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ color: '#00fbff', fontWeight: 'bold', fontSize: '18px', margin: '0 0 5px' }}>{Number(q.amountOut).toFixed(4)} {crypto}</p>
                <a href={q.link} target="_blank" style={{ color: '#0070f3', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}>BUY NOW →</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
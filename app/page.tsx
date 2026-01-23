'use client';

import React, { useState } from 'react';

// --- 1. SEU LOGO EXCLUSIVO (Componente) ---
const LogoRamp = ({ className = "h-10 w-auto" }: { className?: string }) => (
  <div className="flex items-center gap-3">
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="50" cy="50" r="50" fill="url(#grad1)" />
      <path d="M30 65 L30 45 L50 25 L70 45 L70 65" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="opacity-90"/>
      <path d="M42 65 C42 60 58 60 58 65" stroke="white" strokeWidth="4" strokeLinecap="round" />
      <rect x="44" y="25" width="12" height="12" rx="2" fill="white" />
      <defs>
        <linearGradient id="grad1" x1="0" y1="0" x2="100" y2="100">
          <stop offset="0%" stopColor="#2563EB" /> 
          <stop offset="100%" stopColor="#1E40AF" /> 
        </linearGradient>
      </defs>
    </svg>
    <div className="flex flex-col justify-center">
      <span className="text-xl font-black tracking-tighter text-white leading-none">RAMP</span>
      <span className="text-[10px] font-bold tracking-[0.3em] text-blue-400 leading-none">COMPARER</span>
    </div>
  </div>
);

export default function RampComparer() {
  const [amount, setAmount] = useState('100');
  const [currency, setCurrency] = useState('USD');
  const [crypto, setCrypto] = useState('USDT');

  // --- 2. LISTA DE PARCEIROS GLOBAIS (Affiliate Ready) ---
  // Aqui você vai inserir seus links de afiliado no futuro.
  const providers = [
    { 
      name: 'Ramp Network', 
      rate: 0.98, // Taxa simulada
      fee: '2.9%', 
      eta: 'Instant',
      color: 'bg-green-500',
      link: 'https://ramp.network/buy/?ref=SEU_ID_AQUI' // Link de afiliado
    },
    { 
      name: 'Transak', 
      rate: 0.975, 
      fee: '3.5%', 
      eta: '1-3 mins',
      color: 'bg-blue-500',
      link: 'https://global.transak.com/?partnerId=SEU_ID_AQUI' 
    },
    { 
      name: 'MoonPay', 
      rate: 0.97, 
      fee: '4.0%', 
      eta: 'Instant',
      color: 'bg-purple-500',
      link: 'https://www.moonpay.com/buy?apiKey=SEU_KEY_AQUI' 
    },
    { 
      name: 'Banxa', 
      rate: 0.972, 
      fee: '1.9%', 
      eta: '5-10 mins',
      color: 'bg-orange-500',
      link: 'https://banxa.com' 
    },
    { 
      name: 'Guardarian', 
      rate: 0.985, // Melhor taxa simulada
      fee: '2.0%', 
      eta: 'Instant',
      color: 'bg-yellow-500',
      link: 'https://guardarian.com' 
    },
  ];

  // Cálculo Simples para Demo
  const getOutput = (rate: number) => (parseFloat(amount || '0') * rate).toFixed(2);

  // Ordenar por melhor retorno (rate mais alto primeiro)
  const sortedProviders = [...providers].sort((a, b) => b.rate - a.rate);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white font-sans selection:bg-blue-500 selection:text-white">
      
      {/* HEADER */}
      <nav className="border-b border-white/10 bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <LogoRamp className="h-10 w-10" />
          <div className="hidden md:flex gap-6 text-sm font-medium text-slate-400">
            <a href="#" className="hover:text-white transition-colors">How it works</a>
            <a href="#" className="hover:text-white transition-colors">Partners</a>
            <a href="#" className="hover:text-white transition-colors">API for Business</a>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full text-sm font-bold transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)]">
            Connect Wallet
          </button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <main className="max-w-4xl mx-auto px-6 py-16 flex flex-col items-center">
        
        <div className="text-center mb-12 space-y-4">
          <span className="inline-block py-1 px-3 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold uppercase tracking-widest border border-blue-500/20">
            Global Fiat On-Ramp Aggregator
          </span>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
            Buy Crypto at the <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Best Market Rates</span>
          </h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Compare fees and rates from top providers like Transak, Ramp, and MoonPay instantly. Save up to 40% in fees.
          </p>
        </div>

        {/* COMPARISON WIDGET CARD */}
        <div className="w-full bg-[#1E293B] border border-slate-700 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
          
          {/* Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-[#0F172A] p-4 rounded-2xl border border-slate-700 focus-within:border-blue-500 transition-colors">
              <label className="text-xs text-slate-500 font-bold uppercase block mb-2">You Pay</label>
              <div className="flex items-center justify-between">
                <input 
                  type="number" 
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="bg-transparent text-3xl font-bold w-full outline-none placeholder-slate-600"
                  placeholder="0.00"
                />
                <select 
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-slate-800 text-white px-3 py-1 rounded-lg font-bold outline-none cursor-pointer border border-slate-700 ml-2"
                >
                  <option value="USD">USD 🇺🇸</option>
                  <option value="EUR">EUR 🇪🇺</option>
                  <option value="GBP">GBP 🇬🇧</option>
                  <option value="BRL">BRL 🇧🇷</option>
                </select>
              </div>
            </div>

            <div className="bg-[#0F172A] p-4 rounded-2xl border border-slate-700">
              <label className="text-xs text-slate-500 font-bold uppercase block mb-2">You Receive (Estimated)</label>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-slate-400">~ {getOutput(0.98)}</span> {/* Mostra o melhor rate aprox */}
                <select 
                  value={crypto}
                  onChange={(e) => setCrypto(e.target.value)}
                  className="bg-slate-800 text-white px-3 py-1 rounded-lg font-bold outline-none cursor-pointer border border-slate-700 ml-2"
                >
                  <option value="USDT">USDT</option>
                  <option value="ETH">ETH</option>
                  <option value="BTC">BTC</option>
                  <option value="SOL">SOL</option>
                </select>
              </div>
            </div>
          </div>

          {/* Providers List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 pl-1">Best Offers Found</h3>
            
            {sortedProviders.map((provider, index) => (
              <div key={index} className="group bg-[#0F172A] hover:bg-slate-800 border border-slate-700/50 hover:border-blue-500/50 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between transition-all duration-200">
                
                {/* Info Provider */}
                <div className="flex items-center gap-4 w-full md:w-auto mb-4 md:mb-0">
                  <div className={`w-10 h-10 rounded-full ${provider.color} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>
                    {provider.name[0]}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white">{provider.name}</h4>
                      {index === 0 && <span className="bg-green-500/20 text-green-400 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Best Rate</span>}
                    </div>
                    <div className="text-xs text-slate-400 flex gap-3 mt-1">
                      <span>Fee: {provider.fee}</span>
                      <span>•</span>
                      <span>ETA: {provider.eta}</span>
                    </div>
                  </div>
                </div>

                {/* Values & Action */}
                <div className="flex items-center justify-between w-full md:w-auto gap-6">
                  <div className="text-right">
                    <p className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
                      {getOutput(provider.rate)} <span className="text-sm font-normal text-slate-500">{crypto}</span>
                    </p>
                    <p className="text-xs text-slate-500">1 {currency} = {provider.rate} {crypto}</p>
                  </div>
                  
                  <a 
                    href={provider.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="bg-white text-slate-900 hover:bg-blue-500 hover:text-white px-6 py-3 rounded-xl font-bold text-sm transition-all"
                  >
                    Buy
                  </a>
                </div>
              </div>
            ))}
          </div>
          
          <p className="text-center text-xs text-slate-600 mt-6">
            Rates are approximate and include estimated network fees. <br/>
            We may earn a commission from partners at no extra cost to you.
          </p>
        </div>
      </main>
    </div>
  );
}
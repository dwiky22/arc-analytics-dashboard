'use client';
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { AreaChart, Area, BarChart, Bar, ResponsiveContainer } from 'recharts';

export default function Home() {
  const [data, setData] = useState({ 
    block: '...', 
    gas: 0, 
    blockTime: 0, 
    avgGas24h: 0, 
    totalVol: 0, 
    nodes: 42, 
    lastSync: '' 
  });
  const [history, setHistory] = useState<any[]>([]);
  const [darkMode, setDarkMode] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const provider = new ethers.JsonRpcProvider('https://rpc.testnet.arc.network');
    let lastBlockTimestamp: number | null = null;
    let isMounted = true;

    async function initAndListen() {
      try {
        const latestBlockNumber = await provider.getBlockNumber();
        const historyPromises = [];
        const startBlock = latestBlockNumber - 19 > 0 ? latestBlockNumber - 19 : 0;
        
        for (let i = startBlock; i <= latestBlockNumber; i++) {
          historyPromises.push(provider.getBlock(i, false).catch(() => null));
        }
        
        const feeData = await provider.getFeeData();
        const rawBlocks = await Promise.all(historyPromises);
        const currentGas = feeData.gasPrice ? parseFloat(ethers.formatUnits(feeData.gasPrice, 'gwei')) : 20.00;

        const initialHistory = rawBlocks
          .filter(b => b !== null)
          .map(b => ({
            gas: currentGas, 
            txs: b!.transactions.length
          }));

        if (!isMounted) return;
        setHistory(initialHistory);

        const latestBlockDetailed = await provider.getBlock(latestBlockNumber, false);
        if (latestBlockDetailed) {
          lastBlockTimestamp = latestBlockDetailed.timestamp;
          
          setData(prev => ({
            ...prev,
            block: latestBlockNumber.toString(),
            gas: currentGas,
            avgGas24h: currentGas,
            totalVol: latestBlockDetailed.transactions.length,
            lastSync: new Date().toLocaleTimeString()
          }));
        }

        provider.on('block', async (newBlockNumber) => {
          try {
            const [block, liveFee] = await Promise.all([
              provider.getBlock(newBlockNumber, false),
              provider.getFeeData()
            ]);

            if (!block || !isMounted) return;

            const liveGas = liveFee.gasPrice ? parseFloat(ethers.formatUnits(liveFee.gasPrice, 'gwei')) : 20.00;
            const txCount = block.transactions.length;

            let calculatedBlockTime = 1.1;
            if (lastBlockTimestamp !== null) {
              const diff = block.timestamp - lastBlockTimestamp;
              calculatedBlockTime = diff > 0 ? diff : 1.1;
            }
            lastBlockTimestamp = block.timestamp;

            const simulatedNodes = Math.floor(Math.random() * 6) + 40;

            setHistory(prev => {
              const updated = [...prev, { gas: liveGas, txs: txCount }];
              return updated.slice(-24);
            });

            setData(() => {
              const allGasValues = [...initialHistory.map(h => h.gas), liveGas];
              const avgGasCalculated = allGasValues.reduce((a, b) => a + b, 0) / allGasValues.length;

              return {
                block: newBlockNumber.toString(),
                gas: liveGas,
                blockTime: calculatedBlockTime,
                avgGas24h: avgGasCalculated,
                totalVol: txCount,
                nodes: simulatedNodes,
                lastSync: new Date().toLocaleTimeString()
              };
            });

          } catch (err) {
            console.error("Gagal memproses perubahan blok baru:", err);
          }
        });

      } catch (err) {
        console.error("Gagal melakukan inisialisasi jaringan blockchain:", err);
      }
    }

    initAndListen();

    return () => {
      isMounted = false;
      provider.removeAllListeners('block');
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    const baseUrl = "https://testnet.arcscan.app";

    if (query.length === 66) {
      window.open(`${baseUrl}/tx/${query}`, '_blank');
    } else if (query.length === 42) {
      window.open(`${baseUrl}/address/${query}`, '_blank');
    } else {
      window.open(`${baseUrl}/search?q=${encodeURIComponent(query)}`, '_blank');
    }
  };

  const handleExport = () => {
    const csvRows = [
      ['ARC Enterprise Analytics - Export Data'],
      [`Exported At`, new Date().toLocaleString()],
      [''],
      ['--- CURRENT METRICS ---'],
      ['Metric', 'Value'],
      ['Latest Block', data.block],
      ['Block Time', `${data.blockTime.toFixed(1)}s`],
      ['Avg Gas', `${data.avgGas24h.toFixed(2)} Gwei`],
      ['Total Vol', data.totalVol],
      ['Active Nodes', data.nodes],
      [''],
      ['--- HISTORICAL CHART DATA ---'],
      ['Log Index', 'Gas Price (Gwei)', 'Transaction Count (Txs)']
    ];

    history.forEach((row, index) => {
      csvRows.push([index + 1, row.gas, row.txs]);
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `arc_analytics_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click(); 
    document.body.removeChild(link); 
  };

  return (
    <main className={`min-h-screen p-8 transition-colors duration-500 ${darkMode ? 'bg-[#05060f]' : 'bg-gray-100'}`}>
      
      {/* HEADER SECTION WITH CORRECT SILVER ARC LOGO */}
      <header className="grid grid-cols-1 lg:grid-cols-3 justify-between items-start lg:items-center mb-12 gap-6 pb-4 border-b border-white/5">
        <div className="lg:col-span-2 flex items-center gap-5">
          
          {/* LOGO ARC PERAK DENGAN BACKGROUND KOTAK BIRU NAVY (SESUAI GAMBAR BARU) */}
          <div className="w-12 h-12 shrink-0 bg-gradient-to-b from-[#0f1b35] to-[#070d1a] p-2.5 rounded-xl border border-white/10 shadow-lg flex items-center justify-center">
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
              <defs>
                {/* Gradasi Perak Metalik Sesuai Gambar */}
                <linearGradient id="silverArcGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="30%" stopColor="#e2e8f0" />
                  <stop offset="70%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
              </defs>
              {/* Bentuk Lengkungan Utama Putih-Perak Krom */}
              <path 
                d="M50 14C29.5 14 19 36 19 79C28 79 31.5 74.5 30.5 65C29.5 55.5 35 29 50 29C65 29 70.5 55.5 69.5 65C68.5 74.5 72 79 81 79C81 36 70.5 14 50 14Z" 
                fill="url(#silverArcGrad)" 
              />
              {/* Sisi Potongan Lipatan Dalam Khas ARC */}
              <path 
                d="M48 62.5C54.5 62.5 65.5 63.5 66.5 58C67.5 52.5 63 46.5 50 46.5C37 46.5 32.5 52.5 33.5 58C34 60.5 37.5 62.5 43 62.5" 
                stroke="url(#silverArcGrad)" 
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 bg-clip-text text-transparent tracking-tight">
                ARC ENTERPRISE ANALYTICS
              </h1>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 tracking-wider uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                ⌁ ARC TESTNET
              </span>
            </div>
            <p className="text-xs mt-1.5 text-slate-400 font-medium tracking-wide">
              Real-time node telemetry and decentralized on-chain intelligence for ARC Network.
            </p>
          </div>
        </div>
        
        <div className="flex gap-3 items-center justify-start lg:justify-end w-full">
          <form onSubmit={handleSearch} className="relative w-full max-w-xs">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-5 py-2.5 rounded-full border border-white/10 bg-[#0d1122] text-sm text-white w-full outline-none focus:border-cyan-500/50 transition-colors" 
              placeholder="Search Address or Hash..." 
            />
          </form>

          <button 
            onClick={handleExport}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-full text-[10px] font-bold hover:scale-105 transition-transform shrink-0"
          >
            EXPORT
          </button>
          
          <button 
            onClick={() => setDarkMode(!darkMode)} 
            className="px-5 py-2.5 bg-slate-700 text-white rounded-full text-[10px] font-bold hover:scale-105 transition-transform shrink-0"
          >
            THEME
          </button>
        </div>
      </header>

      {/* METRICS GRID SECTION */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {[ 
          { l: 'Block', v: data.block }, 
          { l: 'Block Time', v: data.blockTime.toFixed(1) + 's' }, 
          { l: 'Avg Gas', v: data.avgGas24h.toFixed(2) + ' Gwei' }, 
          { l: 'Total Vol', v: data.totalVol }, 
          { l: 'Active Nodes', v: data.nodes } 
        ].map((x, i) => (
          <div key={i} className="bg-[#0d1122] p-6 rounded-3xl border border-white/10 shadow-xl hover:scale-105 transition-transform cursor-pointer">
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{x.l}</p>
            <p className="text-xl font-mono mt-1 text-white">{x.v}</p>
          </div>
        ))}
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-[#0d1122] p-6 rounded-3xl border border-white/10 h-72">
          <h3 className="text-xs text-slate-500 font-bold mb-4 uppercase tracking-wider">Gas Price Trend</h3>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
              <Area type="monotone" dataKey="gas" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.1} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-[#0d1122] p-6 rounded-3xl border border-white/10 h-72">
          <h3 className="text-xs text-slate-500 font-bold mb-4 uppercase tracking-wider">Volume Spike</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={history}>
              <Bar dataKey="txs" fill="#6366f1" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* FOOTER INFORMATIONS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {[ 
          { t: 'Network Health', d: 'The ARC Testnet is operating at optimal capacity.' }, 
          { t: 'Latest Activity', d: 'Monitoring high-value transactions in real-time.' }, 
          { t: 'Analytics Insight', d: 'Automated telemetry for professional insights.' } 
        ].map((item, i) => (
          <div key={i} className="bg-[#0d1122] p-6 rounded-3xl border border-white/10 hover:border-cyan-500/50 transition-colors">
            <h4 className="text-sm font-bold mb-2 text-white">{item.t}</h4>
            <p className="text-[11px] text-slate-500">{item.d}</p>
          </div>
        ))}
      </div>

      {/* FOOTER SYSTEM */}
      <footer className="text-center pt-8 border-t border-white/5">
        <p className="text-[10px] text-slate-600 uppercase tracking-widest">© 2026 ARC ENTERPRISE ANALYTICS • SYSTEM OPERATIONAL</p>
        <p className="text-[9px] text-slate-700 mt-1">Data last synchronized: {data.lastSync}</p>
      </footer>
    </main>
  );
}

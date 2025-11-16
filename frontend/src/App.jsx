import { useEffect, useMemo, useState } from "react";

const fxList = [
  "USD","EUR","GBP","JPY","CAD","AUD","CHF","CNY","INR","SGD",
  "HKD","NZD","SEK","DKK","PLN","NOK","THB","ZAR","BRL","TRY",
  "KRW","MYR","IDR","HUF","CZK","ILS","PHP","TWD","MXN","AED"
];

function App() {
  const [data, setData] = useState({ ticks: {}, cmc: {}, fx: {} });
  const [cur, setCur] = useState("USD");
  const [user, setUser] = useState({ holdings: {}, logs: [] });
  const [sortKey, setSortKey] = useState("price");
  const [sortDir, setSortDir] = useState("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [lastFxUpdate, setLastFxUpdate] = useState(null);
  const [previousFx, setPreviousFx] = useState({});

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8000/ws");
    ws.onmessage = (e) => setData(JSON.parse(e.data));
    fetch("http://localhost:8000/portfolio").then(r => r.json()).then((p) => setUser(u => ({...u, holdings: p.holdings || {}})));
    fetch("http://localhost:8000/logs").then(r => r.json()).then(logs => setUser(u => ({...u, logs})));
    const poll = setInterval(() => {
      fetch("http://localhost:8000/fx").then(r => r.json()).then(newFx => {
        // Check if rates actually changed
        const cleanFx = { ...newFx };
        delete cleanFx.__last_update;
        delete cleanFx.__update_count;
        
        const ratesChanged = JSON.stringify(cleanFx) !== JSON.stringify(data.fx);
        
        setData(d => ({...d, fx: cleanFx}));
        setPreviousFx(data.fx);
        setLastFxUpdate(new Date());
        
        if (ratesChanged && Object.keys(data.fx).length > 0) {
          console.log("Forex rates updated!");
        }
      }).catch(()=>{});
      fetch("http://localhost:8000/portfolio").then(r => r.json()).then((p) => setUser(u => ({...u, holdings: p.holdings || {}}))).catch(()=>{});
    }, 3000); // Reduced to 3 seconds for more frequent updates
    return () => { ws.close(); clearInterval(poll); };
  }, []);

  const fiat = (usd) => !usd ? "-" : (usd * (data.fx[cur] || 1)).toLocaleString(undefined, { style: "currency", currency: cur });

  const rows = useMemo(() => {
    // Use Binance ticks data instead of CMC since CMC API is limited
    let list = Object.entries(data.ticks).map(([key, tick]) => {
      // Extract symbol from key like "BTCUSDT" -> "BTC"
      const symbol = key.replace('USDT', '');
      const name = symbol; // We'll use symbol as name since we don't have CMC data
      const price = tick.price || 0;
      const chg24 = tick.chg || 0;
      
      return {
        key: symbol.toLowerCase(),
        symbol: symbol,
        name: name,
        price: price,
        chg24: chg24,
        pct1h: 0, // Not available from Binance ticker
        pct7d: 0, // Not available from Binance ticker
        mcap: 0,  // Not available from Binance ticker
        vol24h: 0, // Not available from Binance ticker
        supply: 0, // Not available from Binance ticker
        rank: 0    // Not available from Binance ticker
      };
    });
    
    // Filter out coins with no price
    list = list.filter(c => c.price > 0);
    
    // Apply search filter
    if (searchTerm) {
      const searchUpper = searchTerm.toUpperCase();
      list = list.filter(c => 
        c.symbol.includes(searchUpper) || 
        c.name.includes(searchUpper)
      );
    }
    
    const sorted = [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      const av = a[sortKey] ?? 0; 
      const bv = b[sortKey] ?? 0;
      if (av === bv) return 0; 
      return av > bv ? dir : -dir;
    });
    return sorted.slice(0, 100); // Show top 100 coins
  }, [data, sortKey, sortDir, searchTerm]);

  const topHoldings = Object.entries(user.holdings || {});

  const headerCell = (label, key) => (
    <th className="px-3 py-2 text-left text-xs text-gray-400 cursor-pointer" onClick={() => {
      if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc"); else { setSortKey(key); setSortDir("desc"); }
    }}>
      {label}{sortKey === key ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
    </th>
  );

  // compute live portfolio total using current ticks/cmc prices
  const portfolioTotalUSD = useMemo(() => {
    let total = 0;
    for (const [coin, d] of Object.entries(user.holdings || {})) {
      const sym = coin.toUpperCase();
      const tick = data.ticks[sym + "USDT"];
      const cm = data.cmc[coin] || {};
      const price = tick ? tick.price : (cm.price || d.price || 0);
      total += (d.holdings || 0) * price;
    }
    return total;
  }, [user.holdings, data.ticks, data.cmc]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-gray-200 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center py-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent mb-2">
            🚀 Crypto Tracker Pro
          </h1>
          <p className="text-gray-400">Real-time cryptocurrency prices & forex rates</p>
        </div>

        {/* KPI Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi title="💰 Live Pairs" value={rows.length.toLocaleString()} icon="📊" />
          <Kpi title="🌐 Data Source" value="Binance WS" icon="⚡" />
          <Kpi title="⏱️ Update Freq" value="Real-time" icon="🔄" />
          <Kpi title="💎 Portfolio Value" value={fiat(portfolioTotalUSD)} icon="📈" />
          <div className="flex items-center justify-end bg-gray-900/60 backdrop-blur-xl rounded-2xl border border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">Currency:</span>
              <select className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm" value={cur} onChange={(e) => setCur(e.target.value)}>
                {fxList.map((c) => <option key={c}>{c}</option>)}
              </select>
              <span className="text-xs text-green-400 font-semibold">
                {(data.fx && data.fx[cur]) ? `1 USD = ${(data.fx[cur]).toFixed(4)} ${cur}` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats Bar */}
        <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl border border-gray-800 p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-400">🟢</div>
              <div className="text-xs text-gray-400">Market Status</div>
              <div className="text-sm font-semibold">Open</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400">📈</div>
              <div className="text-xs text-gray-400">24h Volume</div>
              <div className="text-sm font-semibold">High</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-yellow-400">⚡</div>
              <div className="text-xs text-gray-400">Latency</div>
              <div className="text-sm font-semibold">&lt;100ms</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-400">🌍</div>
              <div className="text-xs text-gray-400">Forex Pairs</div>
              <div className="text-sm font-semibold">{data.fx ? Object.keys(data.fx).length : 0}</div>
            </div>
          </div>
        </div>

        {/* Market Table */}
        <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl overflow-hidden">
          <div className="bg-gray-900/80 p-4 border-b border-gray-800">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2">
                📊 Live Crypto Prices
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">Real-time</span>
              </h2>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  placeholder="🔍 Search coins..." 
                  className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <span className="text-xs text-gray-400">
                  {searchTerm ? `Found ${rows.length} results` : `Showing ${Math.min(rows.length, 100)} of ${Object.keys(data.ticks || {}).length} pairs`}
                </span>
              </div>
            </div>
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-900/80 sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-3 text-left text-xs text-gray-400 font-semibold">#</th>
                  {headerCell("Symbol", "symbol")}
                  {headerCell("Price", "price")}
                  {headerCell("24h Change", "chg24")}
                  <th className="px-3 py-3 text-left text-xs text-gray-400 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="overflow-y-auto">
                {rows.slice(0, 50).map((c, i) => (
                  <tr key={c.key} className={`border-t border-gray-800 hover:bg-gray-800/40 transition-colors ${i % 2 ? "bg-gray-900/40" : ""}`}>
                    <td className="px-3 py-3 text-gray-400 font-mono text-xs">{i + 1}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                          {c.symbol.substring(0, 2)}
                        </div>
                        <div>
                          <div className="font-semibold text-white">{c.symbol}</div>
                          <div className="text-xs text-gray-400">{c.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-right">
                      <div className="font-semibold text-white">{fiat(c.price)}</div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        c.chg24 >= 0 
                          ? "bg-green-500/20 text-green-400 border border-green-500/30" 
                          : "bg-red-500/20 text-red-400 border border-red-500/30"
                      }`}>
                        {c.chg24 >= 0 ? "📈" : "📉"} {fmtPct(c.chg24)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-1 text-xs text-green-400">
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                        Live
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Portfolio & Tools */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Enhanced Converter */}
            <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="text-2xl">💱</div>
                <h2 className="text-xl font-bold">Currency Converter</h2>
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full">Crypto & Forex</span>
              </div>
              <Converter data={data} cur={cur} fiat={fiat} />
            </div>

            {/* Forex Rates */}
            <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🌍</div>
                  <h2 className="text-xl font-bold">Live Forex Rates</h2>
                  <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full">30+ Currencies</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                  <span className="text-xs text-green-400">
                    {lastFxUpdate ? `Updated ${Math.round((new Date() - lastFxUpdate) / 1000)}s ago` : "Loading..."}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(data.fx || {}).slice(0, 8).map(([currency, rate]) => {
                  const previousRate = previousFx[currency];
                  const changed = previousRate && previousRate !== rate;
                  const changeDirection = changed ? (rate > previousRate ? "up" : "down") : null;
                  
                  return (
                    <div key={currency} className={`bg-gray-800/50 rounded-lg p-3 text-center hover:bg-gray-800/70 transition-all ${
                      changed ? "ring-2 ring-blue-500/50 animate-pulse" : ""
                    }`}>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <div className="text-xs text-gray-400">{currency}</div>
                        {changeDirection && (
                          <span className={`text-xs ${changeDirection === "up" ? "text-green-400" : "text-red-400"}`}>
                            {changeDirection === "up" ? "📈" : "📉"}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-white">{rate.toFixed(4)}</div>
                      <div className="text-xs text-gray-500">USD/{currency}</div>
                      {changed && (
                        <div className="text-xs text-blue-400 mt-1">Changed!</div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="text-xs text-gray-400">
                  {Object.keys(data.fx || {}).length} currencies tracked • Updates every 3s
                </div>
                <button 
                  onClick={() => {
                    fetch("http://localhost:8000/fx").then(r => r.json()).then(newFx => {
                      const cleanFx = { ...newFx };
                      delete cleanFx.__last_update;
                      delete cleanFx.__update_count;
                      setData(d => ({...d, fx: cleanFx}));
                      setPreviousFx(data.fx);
                      setLastFxUpdate(new Date());
                    });
                  }}
                  className="text-xs bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full hover:bg-blue-500/30 transition-colors"
                >
                  🔄 Refresh Now
                </button>
              </div>
            </div>
          </div>

          {/* Portfolio Section */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="text-2xl">💎</div>
                <h2 className="text-xl font-bold">My Portfolio</h2>
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                  {topHoldings.length} Assets
                </span>
              </div>
              <div className="space-y-3 mb-4">
                {topHoldings.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">📊</div>
                    <p>No assets yet</p>
                    <p className="text-xs">Add your first transaction below</p>
                  </div>
                ) : (
                  topHoldings.map(([c, d]) => (
                    <div key={c} className="bg-gray-800/50 rounded-xl p-4 border border-gray-700 hover:border-gray-600 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                            {c.toUpperCase().substring(0, 2)}
                          </div>
                          <span className="font-bold text-white">{c.toUpperCase()}</span>
                        </div>
                        <span className={`font-bold ${d.unrealized >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {d.unrealized >= 0 ? "📈" : "📉"} {fiat(d.unrealized)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-400 mb-1">
                        Holdings: <span className="text-white font-semibold">{d.holdings.toFixed(4)}</span> | 
                        Avg Cost: <span className="text-white font-semibold">{fiat(d.avg_cost)}</span>
                      </div>
                      <div className="text-sm">
                        Current Value: <span className="text-white font-bold">{fiat(d.value)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Add Transaction */}
            <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="text-2xl">➕</div>
                <h3 className="text-lg font-bold">Add Transaction</h3>
              </div>
              <TxForm
                data={data}
                onAdd={() => {
                  fetch("http://localhost:8000/portfolio").then(r => r.json()).then((p) => setUser(u => ({...u, holdings: p.holdings || {}})));
                  fetch("http://localhost:8000/logs").then(r => r.json()).then(logs => setUser(u => ({...u, logs})));
                }}
              />
            </div>

            {/* Recent Activity */}
            <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="text-2xl">📜</div>
                <h3 className="text-lg font-bold">Recent Activity</h3>
              </div>
              <div className="text-xs space-y-2 max-h-40 overflow-y-auto">
                {(user.logs||[]).length === 0 ? (
                  <div className="text-center py-4 text-gray-400">
                    <p>No recent activity</p>
                  </div>
                ) : (
                  (user.logs||[]).slice(0, 10).map((l, i) => (
                    <div key={i} className="bg-gray-800/30 rounded p-2 text-gray-300">
                      <div className="flex items-center gap-2">
                        <span className="text-green-400">●</span>
                        <span className="text-xs">{new Date(l.ts).toLocaleString()}</span>
                      </div>
                      <div className="ml-4">{l.action}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center py-6 text-gray-400 text-sm">
          <div className="flex items-center justify-center gap-4 mb-2">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              Live Data
            </span>
            <span>⚡ Powered by Binance WebSocket</span>
            <span>🌍 {Object.keys(data.fx || {}).length} Forex Pairs</span>
          </div>
          <p>🚀 Crypto Tracker Pro - Real-time cryptocurrency & forex tracking</p>
        </div>
      </div>
    </div>
  );
}

function Kpi({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-gray-800 bg-gray-900/60 backdrop-blur-xl p-4 hover:border-gray-700 transition-colors">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">{icon || "📊"}</span>
        <div className="text-xs text-gray-400">{title}</div>
      </div>
      <div className="text-xl font-bold text-white">{value}</div>
    </div>
  );
}

function fmtPct(v){
  const n = Number(v ?? 0); return `${n.toFixed(2)}%`;
}
function numClass(v){
  const n = Number(v ?? 0); return n >= 0 ? "text-green-400" : "text-red-400";
}
function sumField(arr, key){
  return arr.reduce((acc, x) => acc + (Number(x[key]) || 0), 0);
}
function formatSupply(v){
  const n = Number(v||0); return n >= 1e9 ? (n/1e9).toFixed(2)+"B" : n >= 1e6 ? (n/1e6).toFixed(2)+"M" : n.toLocaleString();
}

function fiatCompact(usdValue, cur, fxRate){
  const v = Number(usdValue || 0) * Number(fxRate || 1);
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 2 }).format(v);
  } catch {
    if (v >= 1e12) return (v/1e12).toFixed(2) + 'T ' + cur;
    if (v >= 1e9) return (v/1e9).toFixed(2) + 'B ' + cur;
    if (v >= 1e6) return (v/1e6).toFixed(2) + 'M ' + cur;
    if (v >= 1e3) return (v/1e3).toFixed(2) + 'K ' + cur;
    return v.toLocaleString(undefined, { style: 'currency', currency: cur });
  }
}

function Converter({ data, cur, fiat }){
  const [sym, setSym] = useState("BTC");
  const [amt, setAmt] = useState("1");
  const [fiatAmt, setFiatAmt] = useState("");
  const symbol = (sym || "").toUpperCase();
  const tick = data.ticks[symbol + "USDT"]; const cm = data.cmc[(symbol||"").toLowerCase()] || {};
  const price = tick ? tick.price : (cm.price || 0);
  const fx = data.fx[cur] || 1;
  const usdVal = (parseFloat(amt||"0") || 0) * price;
  const fiatVal = usdVal * fx;
  const coinFromFiat = () => {
    const v = parseFloat(fiatAmt||"0") || 0; if (!price || !fx) return 0; return v / fx / price;
  };
  
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Cryptocurrency</label>
          <input 
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
            value={sym} 
            onChange={e=>setSym(e.target.value)} 
            placeholder="BTC" 
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Amount</label>
          <input 
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
            type="number" 
            value={amt} 
            onChange={e=>setAmt(e.target.value)} 
            placeholder="1.0" 
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Value in {cur}</label>
          <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 flex items-center">
            <span className="text-white font-bold text-lg">{fiat(usdVal)}</span>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800/30 rounded-lg p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">
            Current Price: <span className="text-white font-semibold">{price ? `$${price.toLocaleString()}` : "-"}</span>
          </span>
          <span className="text-sm text-gray-400">
            Exchange Rate: <span className="text-white font-semibold">{fx ? `1 USD = ${fx.toFixed(4)} ${cur}` : "-"}</span>
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          <span className="text-xs text-green-400">Live</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-2 md:col-span-2">
          <label className="text-xs text-gray-400">Amount in {cur}</label>
          <input 
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
            type="number" 
            value={fiatAmt} 
            onChange={e=>setFiatAmt(e.target.value)} 
            placeholder={`1000.00 ${cur}`} 
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Equivalent {symbol}</label>
          <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 flex items-center">
            <span className="text-white font-bold text-lg">{coinFromFiat().toFixed(6)} {symbol}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TxForm({ onAdd, data }) {
  const [coin, setCoin] = useState("btc");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [side, setSide] = useState("buy");
  const [search, setSearch] = useState("");

  const symbols = useMemo(() => {
    const ticks = data?.ticks || {};
    const list = Object.keys(ticks)
      .filter(k => k.endsWith("USDT"))
      .map(k => k.replace("USDT", ""));
    return Array.from(new Set(list)).sort();
  }, [data]);

  const filteredSymbols = useMemo(() => {
    if (!search) return symbols;
    const s = search.toUpperCase();
    return symbols.filter(sym => sym.includes(s));
  }, [symbols, search]);

  useEffect(() => {
    const sym = (coin || "").toUpperCase();
    const tick = data?.ticks?.[sym + "USDT"];
    if (tick && tick.price) {
      setPrice(String(tick.price));
    }
  }, [coin, data]);

  const save = async () => {
    if (!coin || !qty || !price) return;
    const body = { coin, qty: parseFloat(qty), price_usd: parseFloat(price), side };
    await fetch("http://localhost:8000/tx", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setQty(""); setPrice(""); onAdd();
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <label className="text-xs text-gray-400">Transaction Type</label>
        <select 
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
          value={side} 
          onChange={(e) => setSide(e.target.value)}
        >
          <option value="buy">🟢 Buy</option>
          <option value="sell">🔴 Sell</option>
        </select>
      </div>
      
      <div className="space-y-2">
        <label className="text-xs text-gray-400">Cryptocurrency</label>
        <div className="space-y-2">
          <input
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:border-blue-500 focus:outline-none transition-colors"
            placeholder="Search (e.g. BTC)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors"
            value={coin.toUpperCase()}
            onChange={(e) => setCoin(e.target.value.toLowerCase())}
          >
            {filteredSymbols.map(sym => (
              <option key={sym} value={sym}>{sym}</option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Quantity</label>
          <input 
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
            placeholder="0.1" 
            type="number" 
            value={qty} 
            onChange={(e) => setQty(e.target.value)} 
          />
        </div>
        
        <div className="space-y-2">
          <label className="text-xs text-gray-400">Price USD (live)</label>
          <input 
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none transition-colors" 
            placeholder="50000" 
            type="number" 
            value={price} 
            readOnly
          />
        </div>
      </div>
      
      <button 
        className={`w-full font-semibold rounded-lg py-3 transition-all transform hover:scale-[1.02] ${
          side === "buy" 
            ? "bg-green-500 hover:bg-green-600 text-black" 
            : "bg-red-500 hover:bg-red-600 text-white"
        }`} 
        onClick={save}
      >
        {side === "buy" ? "🟢 Buy" : "🔴 Sell"} {coin.toUpperCase()}
      </button>
    </div>
  );
}

export default App;

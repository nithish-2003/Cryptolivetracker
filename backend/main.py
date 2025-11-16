import os, json, time, threading, asyncio
from fastapi import FastAPI, WebSocket, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, String, Float, DateTime, Integer, Text
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from pydantic import BaseModel
from datetime import datetime
import requests, websocket

# ---------- CONFIG ----------
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./crypto.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
Base = declarative_base()
app = FastAPI(title="CryptoGod")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- DB ----------
class Tx(Base):
    __tablename__ = "tx"
    id = Column(Integer, primary_key=True)
    user_id = Column(String, index=True)
    coin = Column(String)  # symbol in lowercase, e.g., 'btc'
    qty = Column(Float)
    price_usd = Column(Float)
    side = Column(String)  # buy / sell
    ts = Column(DateTime, default=datetime.utcnow)

class Log(Base):
    __tablename__ = "log"
    id = Column(Integer, primary_key=True)
    user_id = Column(String)
    action = Column(Text)
    ts = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ---------- PRICE ----------
ticks = {}  # symbolUSDT -> {price, chg}
cmc = {}    # symbol(lower) -> full CMC object
fx = {"USD": 1}
FIATS = [
    "USD","EUR","GBP","JPY","CAD","AUD","CHF","CNY","INR","SGD",
    "HKD","NZD","SEK","DKK","PLN","NOK","THB","ZAR","BRL","TRY",
    "KRW","MYR","IDR","HUF","CZK","ILS","PHP","TWD","MXN","AED"
]
CMC_KEY = os.getenv("CMC_KEY")

# ---------- BINANCE WS ----------
def binance_thread():
    def on_msg(ws, msg):
        try:
            data = json.loads(msg)
            for item in data:
                ticks[item["s"]] = {"price": float(item["c"]), "chg": float(item["P"]) if item.get("P") not in (None, "") else 0.0}
        except Exception:
            pass
    ws = websocket.WebSocketApp("wss://stream.binance.com:9443/ws/!ticker@arr", on_message=on_msg)
    ws.run_forever()
threading.Thread(target=binance_thread, daemon=True).start()

# ---------- CMC REST ----------
def cmc_thread():
    url = "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest"
    headers = {"X-CMC_PRO_API_KEY": CMC_KEY} if CMC_KEY else {}
    while True:
        try:
            r = requests.get(url, headers=headers, params={"start": 1, "limit": 5000, "convert": "USD"}, timeout=20)
            r.raise_for_status()
            data = r.json().get("data", [])
            for coin in data:
                symbol = (coin.get("symbol") or "").lower()
                q = coin.get("quote", {}).get("USD", {})
                cmc[symbol] = {
                    "price": q.get("price", 0.0),
                    "mcap": q.get("market_cap", 0.0),
                    "pct": q.get("percent_change_24h") or 0.0,
                    "symbol": coin.get("symbol"),
                    "name": coin.get("name"),
                    "rank": coin.get("cmc_rank"),
                    "pct1h": q.get("percent_change_1h") or 0.0,
                    "pct24h": q.get("percent_change_24h") or 0.0,
                    "pct7d": q.get("percent_change_7d") or 0.0,
                    "vol24h": q.get("volume_24h") or 0.0,
                    "supply": coin.get("circulating_supply") or 0.0,
                }
        except Exception:
            pass
        time.sleep(10)
threading.Thread(target=cmc_thread, daemon=True).start()

# ---------- REAL-TIME FOREX (2 s) ----------
def fx_thread():
    while True:
        try:
            rates = {}
            # Provider 1: open.er-api.com
            try:
                r1 = requests.get("https://open.er-api.com/v6/latest/USD", timeout=1.5)
                if r1.ok:
                    d1 = r1.json()
                    if d1.get("result") in ("success", None) and isinstance(d1.get("rates"), dict):
                        rates = d1["rates"]
            except Exception:
                pass
            # Provider 2: exchangerate.host
            if not rates:
                try:
                    r2 = requests.get("https://api.exchangerate.host/latest?base=USD", timeout=1.5)
                    if r2.ok:
                        d2 = r2.json()
                        if isinstance(d2.get("rates"), dict):
                            rates = d2["rates"]
                except Exception:
                    pass
            # Provider 3: frankfurter.app
            if not rates:
                try:
                    r3 = requests.get("https://api.frankfurter.app/latest?from=USD", timeout=1.5)
                    if r3.ok:
                        d3 = r3.json()
                        if isinstance(d3.get("rates"), dict):
                            rates = d3["rates"]
                except Exception:
                    pass
            out = {c: float(rates.get(c, 0) or 0) for c in FIATS}
            out["USD"] = 1.0
            out["__provider"] = "open.er-api" if rates else "fallback"
            out["__ts"] = datetime.utcnow().isoformat()
            fx.clear(); fx.update(out)
        except Exception:
            pass
        time.sleep(2)
threading.Thread(target=fx_thread, daemon=True).start()

# ---------- CALC ----------
def fifo(rows):
    lots = []
    for q, p in rows:
        if q > 0:
            lots.append((q, p))
        else:
            rem = abs(q)
            while rem and lots:
                lot_q, lot_p = lots.pop(0)
                if lot_q <= rem:
                    rem -= lot_q
                else:
                    lots.insert(0, (lot_q - rem, lot_p))
                    rem = 0
    holdings = sum(q for q, _ in lots)
    avg_cost = sum(q * p for q, p in lots) / holdings if holdings else 0
    return holdings, avg_cost

# ---------- ENDPOINTS ----------
class TxIn(BaseModel):
    coin: str
    qty: float
    price_usd: float
    side: str  # buy / sell

@app.post("/tx")
def add_tx(body: TxIn, user_id: str = "default", db: Session = Depends(get_db)):
    coin = body.coin.lower()
    if body.side not in ("buy", "sell"):
        raise HTTPException(status_code=400, detail="side must be 'buy' or 'sell'")
    db.add(Tx(user_id=user_id, coin=coin, qty=body.qty, price_usd=body.price_usd, side=body.side))
    db.add(Log(user_id=user_id, action=f"{body.side} {body.qty} {coin} @ ${body.price_usd}"))
    db.commit()
    return {"ok": True}

@app.get("/portfolio")
def portfolio(user_id: str = "default", db: Session = Depends(get_db)):
    rows = db.query(Tx).filter(Tx.user_id == user_id).all()
    coins = {r.coin for r in rows}
    out = {}
    for c in coins:
        c_rows = [(r.qty if r.side == "buy" else -r.qty, r.price_usd) for r in rows if r.coin == c]
        h, avg = fifo(c_rows)
        tick = ticks.get(c.upper() + "USDT", {})
        price = tick.get("price") or (cmc.get(c, {}) or {}).get("price", 0)
        out[c] = {
            "price": price,
            "value": h * price,
            "avg_cost": avg,
            "unrealized": h * (price - avg),
            "holdings": h,
            "chg24": tick.get("chg") if tick else (cmc.get(c, {}) or {}).get("pct", 0),
        }
    return {"holdings": out}

@app.get("/logs")
def logs(user_id: str = "default", db: Session = Depends(get_db)):
    items = (
        db.query(Log)
        .filter(Log.user_id == user_id)
        .order_by(Log.ts.desc())
        .limit(100)
        .all()
    )
    return [{"id": i.id, "user_id": i.user_id, "action": i.action, "ts": i.ts.isoformat()} for i in items]

@app.get("/ticks")
def get_ticks():
    # Return first 50 ticks for debugging
    return dict(list(ticks.items())[:50])

@app.get("/debug")
def debug_data():
    return {
        "ticks_count": len(ticks),
        "cmc_count": len(cmc),
        "fx_count": len(fx),
        "sample_ticks": dict(list(ticks.items())[:5]),
        "sample_cmc": dict(list(cmc.items())[:3]),
        "cmc_key_valid": bool(CMC_KEY),
        "cmc_status": "API limit exceeded - using Binance data only",
        "data_source": "Binance WebSocket (real-time)",
        "threads_active": "binance, fx threads running"
    }

@app.get("/fx")
def get_fx():
    fx_with_timestamp = fx.copy()
    fx_with_timestamp["__last_update"] = datetime.utcnow().isoformat()
    fx_with_timestamp["__update_count"] = getattr(get_fx, '_update_count', 0) + 1
    setattr(get_fx, '_update_count', fx_with_timestamp["__update_count"])
    return fx_with_timestamp

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    while True:
        await ws.send_json({"ticks": ticks, "cmc": cmc, "fx": fx})
        await asyncio.sleep(1)
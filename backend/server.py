from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
import socketio
import asyncio
from datetime import datetime, timezone
from collections import defaultdict, deque
from kiteconnect import KiteTicker
import threading

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Sector definitions
SECTOR_DEFINITIONS = {
    "METAL": ["ADANIENT","HINDALCO","JSWSTEEL","HINDZINC","APLAPOLLO",
              "TATASTEEL","JINDALSTEL","VEDL","SAIL","NATIONALUM","NMDC"],
    "PSUS": ["BANKINDIA","PNB","INDIANB","SBIN","UNIONBANK","BANKBARODA","CANBK"],
    "REALTY": ["PHOENIXLTD","GODREJPROP","LODHA","OBEROIRLTY","DLF","PRESTIGE","NBCC","NCC"],
    "ENERGY": ["CGPOWER","RELIANCE","GMRAIRPORT","JSWENERGY","ONGC","POWERGRID","BLUESTARCO",
               "COALINDIA","SUZLON","IREDA","IOC","IGL","TATAPOWER","INOXWIND","MAZDOCK",
               "PETRONET","SOLARINDS","ADANIGREEN","NTPC","OIL","BDL","BPCL","NHPC",
               "POWERINDIA","ADANIENSOL","HINDPETRO","TORRENTPOWER"],
    "AUTO": ["BOSCHLTD","TIINDIA","HEROMOTOCO","M&M","EICHERMOT","EXIDEIND","BAJAJ-AUTO",
             "ASHOKLEY","MARUTI","TITAGARH","TVSMOTOR","MOTHERSON","SONACOMS","UNOMINDA",
             "TMPV","BHARATFORG"],
    "IT": ["KAYNES","TATATECH","LTIM","CYIENT","MPHASIS","TCS","CAMS","OFSS","HFCL",
           "TECHM","TATAELXSI","HCLTECH","WIPRO","KPITTECH","COFORGE","PERSISTENT","INFY"],
    "PHARMA": ["CIPLA","ALKEM","BIOCON","DRREDDY","MANKIND","TORNTPHARM","ZYDUSLIFE",
               "DIVISLAB","LUPIN","PPLPHARMA","LAURUSLABS","FORTIS","AUROPHARMA",
               "GLENMARK","SUNPHARMA"],
    "FMCG": ["ETERNAL","MARICO","NYKAA","NESTLEIND","VBL","COLPAL","HINDUNILVR",
             "PATANJALI","DMART","DABUR","GODREJCP","BRITANNIA","UNITDSPR","ITC",
             "TATACONSUM","KALYANKJIL","SUPREMEIND"],
    "CEMENT": ["SHREECEM","DALBHARAT","AMBUJACEM","ULTRACEMCO"],
    "FINANCE": ["PNBHOUSING","BAJAJFINSV","ICICIPRULI","NUVAMA","HDFCLIFE","SAMMAANCAP",
                "ANGELONE","RECLTD","BAJFINANCE","BSE","MAXHEALTH","ICICIGI","HUDCO",
                "CHOLAFIN","PFC","HDFCAMC","MUTHOOTFIN","PAYTM","JIOFIN","SHRIRAMFIN",
                "SBICARD","POLICYBZR","SBILIFE","LICHSGFIN","LICI","MANAPPURAM",
                "IRFC","IIFL","CDSL"],
    "BANK": ["IDFCFIRSTB","FEDERALBNK","INDUSINDBK","HDFCBANK","SBIN","KOTAKBANK",
             "AUBANK","CANBK","BANDHANBNK","RBLBANK","ICICIBANK","AXISBANK"],
    "NIFTY_50": ["ADANIENT","ADANIPORTS","APOLLOHOSP","ASIANPAINT","AXISBANK","BAJAJ-AUTO",
                 "BAJFINANCE","BAJAJFINSV","BEL","BHARTIARTL","CIPLA","COALINDIA","DRREDDY",
                 "EICHERMOT","GRASIM","HCLTECH","HDFCBANK","HDFCLIFE","HINDALCO","HINDUNILVR",
                 "ICICIBANK","INFY","INDIGO","ITC","JIOFIN","JSWSTEEL","KOTAKBANK","LT","M&M",
                 "MARUTI","MAXHEALTH","NESTLEIND","NTPC","ONGC","POWERGRID","RELIANCE","SBILIFE",
                 "SHRIRAMFIN","SBIN","SUNPHARMA","TCS","TATACONSUM","TATASTEEL","TECHM","TITAN",
                 "TRENT","ULTRACEMCO","WIPRO","TATAMOTORS","ETERNAL"],
    "MIDCAP": ["RVNL","MPHASIS","HINDPETRO","PAGEIND","POLYCAB","LUPIN","IDFCFIRSTB",
               "CONCOR","CUMMINSIND","VOLTAS","BHARATFORG","FEDERALBNK","INDHOTEL",
               "COFORGE","ASHOKLEY","PERSISTENT","UPL","GODREJPROP","AUROPHARMA",
               "AUBANK","ASTRAL","HDFCAMC","JUBLFOOD","PIIND"]
}

# Store tick data
stock_data = defaultdict(lambda: {
    'ticks': deque(maxlen=100),
    'last_price': 0,
    'open_price': 0,
    'volume': 0,
    'total_buy_qty': 0,
    'total_sell_qty': 0,
    'symbol': ''
})

# Socket.IO setup
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',
    logger=False,
    engineio_logger=False
)
fastapi_app = FastAPI()
api_router = APIRouter(prefix="/api")

# KiteTicker instance
kws = None
kite_thread = None

@sio.event
async def connect(sid, environ):
    logger.info(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")

def on_ticks(ws, ticks):
    """Callback to receive ticks"""
    for tick in ticks:
        instrument_token = tick['instrument_token']
        
        # Update stock data
        if stock_data[instrument_token]['open_price'] == 0:
            stock_data[instrument_token]['open_price'] = tick.get('last_price', 0)
        
        stock_data[instrument_token].update({
            'last_price': tick.get('last_price', 0),
            'volume': tick.get('volume_traded', 0),
            'symbol': tick.get('tradable', True)
        })
        
        # Store tick for momentum calculation
        stock_data[instrument_token]['ticks'].append({
            'price': tick.get('last_price', 0),
            'volume': tick.get('volume_traded', 0),
            'timestamp': datetime.now(timezone.utc)
        })

def on_connect(ws, response):
    logger.info("Kite WebSocket connected")

def on_close(ws, code, reason):
    logger.info(f"Kite WebSocket closed: {code} - {reason}")

def on_error(ws, code, reason):
    logger.error(f"Kite WebSocket error: {code} - {reason}")

def calculate_rfactor(symbol_data):
    """Calculate R-Factor for institutional money flow detection"""
    if len(symbol_data['ticks']) < 2:
        return 0, 0  # Return rfactor and volume_spike_pct
    
    ticks = list(symbol_data['ticks'])
    
    # Price momentum
    first_price = ticks[0]['price']
    last_price = ticks[-1]['price']
    
    if first_price == 0:
        return 0, 0
    
    price_change_pct = abs((last_price - first_price) / first_price * 100)
    
    # Volume intensity
    recent_volume = sum([t['volume'] for t in ticks[-5:]]) if len(ticks) >= 5 else ticks[-1]['volume']
    avg_volume = sum([t['volume'] for t in ticks]) / len(ticks) if len(ticks) > 0 else 1
    volume_ratio = recent_volume / avg_volume if avg_volume > 0 else 1
    
    # Calculate volume spike percentage
    volume_spike_pct = ((volume_ratio - 1) * 100) if volume_ratio > 0 else 0
    
    # Tick frequency (consistency)
    tick_frequency = len(ticks) / 100  # Normalized by max ticks stored
    
    # Calculate R-Factor (scale 1-10)
    rfactor = (price_change_pct * 0.5 + volume_ratio * 3 + tick_frequency * 2)
    rfactor = min(max(int(rfactor), 1), 10)  # Clamp between 1-10
    
    return rfactor, volume_spike_pct

# Symbol to token mapping (common NSE stocks)
SYMBOL_TOKEN_MAP = {
    'RELIANCE': 738561, 'TCS': 2953217, 'INFY': 408065, 'TATASTEEL': 3465729,
    'SBIN': 348929, 'HDFCBANK': 975873, 'ICICIBANK': 1270529, 'AXISBANK': 5215745,
    'HINDALCO': 779521, 'JSWSTEEL': 2952193
}

# Reverse mapping
TOKEN_SYMBOL_MAP = {v: k for k, v in SYMBOL_TOKEN_MAP.items()}

async def generate_mock_data():
    """Generate mock market data for demonstration"""
    import random
    
    while True:
        try:
            # Generate mock data for all symbols
            for sector_name, symbols in SECTOR_DEFINITIONS.items():
                for symbol in symbols[:5]:  # Limit to 5 stocks per sector
                    # Create a pseudo-token
                    token = hash(symbol) % 1000000
                    
                    # Initialize if not exists
                    if stock_data[token]['open_price'] == 0:
                        base_price = random.uniform(100, 5000)
                        stock_data[token]['open_price'] = base_price
                        stock_data[token]['last_price'] = base_price
                        stock_data[token]['symbol'] = symbol
                    
                    # Simulate price movement
                    current_price = stock_data[token]['last_price']
                    price_change = random.uniform(-2, 2)  # ±2% change
                    new_price = current_price * (1 + price_change / 100)
                    
                    # Update stock data
                    stock_data[token]['last_price'] = new_price
                    stock_data[token]['volume'] = random.randint(10000, 1000000)
                    
                    # Add tick
                    stock_data[token]['ticks'].append({
                        'price': new_price,
                        'volume': stock_data[token]['volume'],
                        'timestamp': datetime.now(timezone.utc)
                    })
            
            await asyncio.sleep(2)  # Update every 2 seconds
        except Exception as e:
            logger.error(f"Error generating mock data: {e}")
            await asyncio.sleep(5)

def calculate_sector_analysis():
    """Calculate sector-level buying/selling pressure and top stocks"""
    sector_analysis = {}
    all_stocks = []
    
    for sector_name, symbols in SECTOR_DEFINITIONS.items():
        sector_stocks = []
        total_buying = 0
        total_selling = 0
        
        for symbol in symbols:
            # Find matching stock data by symbol
            token = None
            data = None
            
            # Check if we have real data from Kite
            if symbol in SYMBOL_TOKEN_MAP:
                real_token = SYMBOL_TOKEN_MAP[symbol]
                if real_token in stock_data and stock_data[real_token]['last_price'] > 0:
                    token = real_token
                    data = stock_data[real_token]
            
            # Otherwise check mock data
            if not data:
                mock_token = hash(symbol) % 1000000
                if mock_token in stock_data and stock_data[mock_token]['last_price'] > 0:
                    token = mock_token
                    data = stock_data[mock_token]
            
            if data and data['open_price'] > 0:
                price_change = data['last_price'] - data['open_price']
                price_change_pct = (price_change / data['open_price'] * 100) if data['open_price'] > 0 else 0
                
                rfactor, volume_spike_pct = calculate_rfactor(data)
                
                stock_info = {
                    'symbol': symbol,
                    'last_price': data['last_price'],
                    'open_price': data['open_price'],
                    'price_change': price_change,
                    'price_change_pct': price_change_pct,
                    'volume': data['volume'],
                    'rfactor': rfactor,
                    'volume_spike_pct': volume_spike_pct,
                    'sector': sector_name
                }
                
                sector_stocks.append(stock_info)
                all_stocks.append(stock_info)
                
                if price_change > 0:
                    total_buying += abs(price_change_pct) * rfactor
                else:
                    total_selling += abs(price_change_pct) * rfactor
        
        if sector_stocks:
            net_pressure = total_buying - total_selling
            # Calculate average R-Factor for the sector
            avg_rfactor = sum(s['rfactor'] for s in sector_stocks) / len(sector_stocks) if sector_stocks else 0
            sector_analysis[sector_name] = {
                'sector': sector_name,
                'total_buying': round(total_buying, 2),
                'total_selling': round(total_selling, 2),
                'net_pressure': round(net_pressure, 2),
                'avg_rfactor': round(avg_rfactor, 2),
                'stocks': sector_stocks,
                'stock_count': len(sector_stocks)
            }
    
    # Get top 10 upside and downside
    top_upside = sorted([s for s in all_stocks if s['price_change_pct'] > 0],
                       key=lambda x: x['rfactor'], reverse=True)[:10]
    top_downside = sorted([s for s in all_stocks if s['price_change_pct'] < 0],
                         key=lambda x: x['rfactor'], reverse=True)[:10]
    
    return {
        'sectors': sector_analysis,
        'top_upside': top_upside,
        'top_downside': top_downside,
        'timestamp': datetime.now(timezone.utc).isoformat()
    }

async def broadcast_updates():
    """Broadcast market updates to all connected clients"""
    while True:
        try:
            analysis = calculate_sector_analysis()
            await sio.emit('market_update', analysis)
            await asyncio.sleep(3)  # Update every 3 seconds
        except Exception as e:
            logger.error(f"Error broadcasting updates: {e}")
            await asyncio.sleep(5)

def start_kite_websocket():
    """Start Kite WebSocket in a separate thread"""
    api_key = os.environ.get('KITE_API_KEY')
    access_token = os.environ.get('KITE_ACCESS_TOKEN')
    
    global kws
    kws = KiteTicker(api_key, access_token)
    
    kws.on_ticks = on_ticks
    kws.on_connect = on_connect
    kws.on_close = on_close
    kws.on_error = on_error
    
    # Common NSE stock tokens - this is a representative list
    # In production, fetch from Kite instruments API
    tokens = [
        738561,   # RELIANCE
        2953217,  # TCS
        408065,   # INFY
        3465729,  # TATASTEEL
        348929,   # SBIN
        975873,   # HDFCBANK
        1270529,  # ICICIBANK
        5215745,  # AXISBANK
        779521,   # HINDALCO
        2952193,  # JSWSTEEL
    ]
    
    def on_connect_subscribe(ws, response):
        logger.info(f"Subscribing to {len(tokens)} tokens...")
        try:
            ws.subscribe(tokens)
            ws.set_mode(ws.MODE_FULL, tokens)
            logger.info("Successfully subscribed to tokens")
        except Exception as e:
            logger.error(f"Error subscribing: {e}")
    
    kws.on_connect = on_connect_subscribe
    
    try:
        kws.connect(threaded=True)
        logger.info("Kite WebSocket connection initiated")
    except Exception as e:
        logger.error(f"Error connecting to Kite WebSocket: {e}")
        logger.info("Starting mock data generation...")
        # Start mock data generation if Kite fails
        asyncio.create_task(generate_mock_data())

@api_router.get("/")
async def root():
    return {"message": "Market Analysis API", "status": "running"}

@api_router.get("/market-data")
async def get_market_data():
    """Get current market analysis"""
    return calculate_sector_analysis()

@fastapi_app.on_event("startup")
async def startup():
    logger.info("Server starting...")
    
    # Start mock data generation for demonstration
    asyncio.create_task(generate_mock_data())
    
    # Start Kite WebSocket in a thread (will fall back to mock if fails)
    global kite_thread
    kite_thread = threading.Thread(target=start_kite_websocket, daemon=True)
    kite_thread.start()
    
    # Start broadcasting task
    asyncio.create_task(broadcast_updates())

@fastapi_app.on_event("shutdown")
async def shutdown():
    logger.info("Server shutting down...")
    if kws:
        kws.close()
    client.close()

fastapi_app.include_router(api_router)

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Wrap FastAPI with Socket.IO
socket_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path='/api/socket.io')
app = socket_app
# Live Market Sector Analysis Dashboard

A professional real-time trading dashboard that analyzes market sectors using Kite WebSocket live ticks to identify institutional money flow and buying/selling pressure.

## Features

### 🎯 Core Functionality

1. **Live Sector Analysis**
   - Real-time monitoring of 13 market sectors (Metal, PSUs, Realty, Energy, Auto, IT, Pharma, FMCG, Cement, Finance, Bank, Nifty 50, MidCap)
   - Tracks buying and selling pressure for each sector
   - Calculates net pressure to identify sector momentum

2. **R-Factor Analysis**
   - **R-Factor** measures institutional money flow intensity
   - Scale: 1-10 (higher = more aggressive institutional activity)
   - Formula: `R-Factor = (Price Momentum × Volume Intensity × Trade Frequency)`
   - Helps identify where big money is flowing

3. **Top Movers Tracking**
   - **Top 10 Upside**: Stocks with highest buying pressure (ranked by R-Factor)
   - **Top 10 Downside**: Stocks with highest selling pressure (ranked by R-Factor)
   - Real-time updates every 3 seconds

4. **Live Market Data**
   - Connects to Kite WebSocket for live tick data
   - 5-minute timeframe analysis
   - Price momentum with volume analysis
   - Current trading session tracking (since market open)

### 🎨 Professional Trading UI

- **Dark Theme**: Professional trading terminal aesthetic
- **Real-time Updates**: Live data streaming via Socket.IO
- **Responsive Design**: Works on desktop and tablets
- **Color-Coded Indicators**:
  - 🟢 Green = Buying/Upside
  - 🔴 Red = Selling/Downside
  - 🔵 Blue = R-Factor badges
- **Live Status Indicator**: Shows connection status with pulsing animation

## Architecture

### Backend (FastAPI)
- **Kite WebSocket Integration**: Connects to Kite Connect API for live tick data
- **Data Processing Engine**: Calculates price momentum, volume metrics, and R-Factor
- **Sector Aggregation**: Groups stocks by sector and calculates net pressure
- **Socket.IO Broadcasting**: Pushes updates to frontend every 3 seconds

### Frontend (React)
- **Real-time Dashboard**: Displays all sectors and top movers
- **Socket.IO Client**: Receives live updates from backend
- **Professional UI**: Trading terminal inspired design
- **Responsive Tables**: Shows detailed stock information

## R-Factor Calculation

The R-Factor is calculated using three key metrics:

```
R-Factor = (Price Momentum Score × Volume Score × Consistency Score)

Where:
- Price Momentum Score = abs(price_change_percentage) / 5  (normalized)
- Volume Score = current_volume / average_volume  (volume spike detection)
- Consistency Score = number_of_ticks / time_window  (trade frequency)

Final R-Factor = rounded to 1-10 scale
```

**Interpretation:**
- **R-Factor 8-10**: Very aggressive institutional activity (high confidence)
- **R-Factor 5-7**: Moderate institutional interest
- **R-Factor 1-4**: Lower institutional participation

## Setup & Installation

### Prerequisites
- Kite Connect API credentials
- Python 3.11+
- Node.js 18+
- MongoDB

### Backend Setup

1. Install dependencies:
```bash
cd /app/backend
pip install -r requirements.txt
```

2. Configure environment variables in `.env`:
```env
KITE_API_KEY=your_api_key
KITE_ACCESS_TOKEN=your_access_token
MONGO_URL=mongodb://localhost:27017
DB_NAME=test_database
```

3. The backend will:
   - Connect to Kite WebSocket
   - Start receiving live tick data
   - Calculate R-Factor and sector analysis
   - Broadcast updates via Socket.IO

### Frontend Setup

1. Install dependencies:
```bash
cd /app/frontend
yarn install
```

2. The frontend automatically connects to backend via `REACT_APP_BACKEND_URL`

## Usage

### Interpreting the Dashboard

1. **Sector Overview Cards**
   - Shows total buying and selling pressure
   - Net pressure indicates overall sector direction
   - Stock count shows number of active stocks tracked

2. **Top 10 Upside Table**
   - Stocks with strongest buying pressure
   - Sorted by R-Factor (institutional interest)
   - Look for high R-Factor + high % change

3. **Top 10 Downside Table**
   - Stocks with strongest selling pressure
   - Also sorted by R-Factor
   - Helps identify institutional exits

### Trading Insights

- **Sector Rotation**: Compare net pressure across sectors to identify where money is rotating
- **Institutional Flow**: High R-Factor stocks indicate where big money is moving
- **Momentum Confirmation**: Look for stocks with high R-Factor AND high price change %
- **Risk Assessment**: Sectors with high selling pressure may indicate sector-wide concerns

## API Endpoints

### GET `/api/market-data`
Returns current market analysis snapshot

**Response:**
```json
{
  "sectors": {
    "METAL": {
      "sector": "METAL",
      "total_buying": 158.13,
      "total_selling": 45.57,
      "net_pressure": 112.56,
      "stock_count": 6,
      "stocks": [...]
    },
    ...
  },
  "top_upside": [...],
  "top_downside": [...],
  "timestamp": "2026-01-21T18:05:00Z"
}
```

### WebSocket Connection
- **Path**: `/api/socket.io`
- **Event**: `market_update`
- **Frequency**: Every 3 seconds

## Technical Stack

- **Backend**: FastAPI, Python 3.11
- **Frontend**: React 19, Socket.IO Client
- **WebSocket**: Kite Connect WebSocket, Socket.IO
- **Database**: MongoDB (for future enhancements)
- **Styling**: Custom CSS with dark theme

## Notes

- **Market Hours**: Works during live market hours when Kite API is active
- **Demo Mode**: Includes mock data generation for testing outside market hours
- **Token Mapping**: Currently uses a subset of NSE tokens; expand as needed
- **Rate Limits**: Respects Kite API rate limits

## Future Enhancements

- Add historical data comparison
- Alert system for high R-Factor movements
- Intraday charts for individual stocks
- Export functionality for analysis
- Watchlist feature
- Options flow analysis
- FII/DII data integration

## Credits

Built with Kite Connect API for live market data.

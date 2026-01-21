# Live Market Sector Analysis Dashboard

A professional real-time trading dashboard with **interactive vertical histograms** that analyzes market sectors using Kite WebSocket live ticks to identify institutional money flow and buying/selling pressure.

## 🎯 Key Features

### 1. **Interactive Sector Histograms**
- **Visual vertical bars** showing net buying (green) or net selling (red) pressure
- **Height-scaled** based on intensity of sector movement
- **Click any sector** to drill down into detailed stock analysis
- Real-time animated updates with glowing effects

### 2. **R-Factor Institutional Money Flow**
- Scale: **1-10** (higher = more aggressive institutional activity)
- Formula: `R-Factor = (Price Momentum × Volume Intensity × Trade Frequency)`
- Identifies where big money (institutions) are buying or selling

### 3. **Sector Detail Pages**
When you click on any sector histogram, you get:
- **Sector Summary Cards**: Total buying, selling, and net pressure
- **Complete Stock List**: All stocks in that sector ranked by R-Factor
- **Real-time Data**: Symbol, price, change %, volume, and R-Factor for each stock
- **Back Button**: Easy navigation back to overview

### 4. **Top Movers Quick View**
- **Top 5 Upside**: Stocks with highest buying pressure
- **Top 5 Downside**: Stocks with highest selling pressure
- Quick snapshot on the main dashboard

### 5. **Live Market Data**
- Connects to **Kite WebSocket** for live tick data
- **5-minute timeframe** analysis
- **Real-time updates** every 3 seconds
- Price momentum with volume analysis

## 📊 Dashboard Sections

### Main Overview Page
1. **Sector Pressure Histogram** - Visual bars for all 13 sectors
2. **Legend** - Color-coded guide (Green = Buying, Red = Selling)
3. **Top 5 Movers** - Quick cards showing best/worst performers

### Sector Detail Page (Click any histogram)
1. **Sector Header** - Shows sector name and stock count
2. **Summary Cards** - Total buying, selling, and net pressure metrics
3. **All Stocks Table** - Complete list with:
   - Rank (by R-Factor)
   - Symbol
   - Current Price
   - Price Change (₹ and %)
   - Volume
   - R-Factor Badge

## 🎨 Visual Design

- **Professional Dark Theme**: Trading terminal aesthetic
- **Gradient Bars**: 
  - Green gradient for buying (emerald to teal)
  - Red gradient for selling (red to crimson)
- **Hover Effects**: Bars scale up on hover
- **Glowing Shadows**: Active sectors have ambient glow
- **Color-Coded Data**:
  - 🟢 Green = Positive/Buying
  - 🔴 Red = Negative/Selling
  - 🔵 Blue = High R-Factor (7-10)
  - 🟡 Yellow = Medium R-Factor (4-6)
  - 🔴 Red = Low R-Factor (1-3)

## 📈 Sectors Tracked

The dashboard monitors these 13 sectors:

1. **METAL** (6 stocks) - Adani Ent, Hindalco, JSW Steel, etc.
2. **PSUS** (5 stocks) - Bank of India, PNB, Indian Bank, etc.
3. **REALTY** (5 stocks) - Phoenix Ltd, Godrej Prop, Lodha, DLF, etc.
4. **ENERGY** (6 stocks) - Reliance, ONGC, Power Grid, Coal India, etc.
5. **AUTO** (5 stocks) - Bosch, Hero Moto, M&M, Maruti, etc.
6. **IT** (7 stocks) - TCS, Infosys, Wipro, HCL Tech, etc.
7. **PHARMA** (5 stocks) - Cipla, Dr Reddy's, Sun Pharma, etc.
8. **FMCG** (5 stocks) - HUL, ITC, Britannia, Dabur, etc.
9. **CEMENT** (4 stocks) - UltraTech, Shree Cement, Dalmia, etc.
10. **FINANCE** (5 stocks) - Bajaj Finance, HDFC AMC, etc.
11. **BANK** (7 stocks) - HDFC Bank, ICICI Bank, Axis Bank, etc.
12. **NIFTY_50** (24 stocks) - Top index constituents
13. **MIDCAP** (8 stocks) - Mid-cap index stocks

## 🚀 How to Use

### Viewing Sector Analysis
1. Open the dashboard to see the **histogram overview**
2. Observe which sectors have the **tallest green bars** (strongest buying)
3. Observe which sectors have the **tallest red bars** (strongest selling)

### Drilling Down into Sectors
1. **Click on any histogram bar**
2. View the **sector detail page** with all stocks
3. Stocks are **ranked by R-Factor** (highest institutional interest first)
4. See real-time price, change %, volume for each stock
5. Click **← Back** button to return to overview

### Interpreting R-Factor
- **R-Factor 8-10**: Very aggressive institutional activity (high confidence)
- **R-Factor 5-7**: Moderate institutional interest
- **R-Factor 1-4**: Lower institutional participation

### Trading Insights
- **Sector Rotation**: Compare histogram heights to see where money is rotating
- **Institutional Flow**: High R-Factor stocks = big money moving
- **Momentum Confirmation**: Look for high R-Factor + high % change
- **Risk Assessment**: Red bars indicate selling pressure

## 🛠️ Technical Stack

- **Backend**: FastAPI, Kite WebSocket, Socket.IO
- **Frontend**: React 19, React Router, Socket.IO Client
- **Real-time**: WebSocket updates every 3 seconds
- **Database**: MongoDB (for future enhancements)
- **Styling**: Custom CSS with gradient animations

## ⚙️ Setup

### Backend Configuration
Update `/app/backend/.env` with your Kite credentials:
```env
KITE_API_KEY=your_api_key
KITE_ACCESS_TOKEN=your_access_token
```

**Important**: Kite access token expires daily at 3:30 AM and needs to be regenerated.

### Quick Update Command
```bash
# Update access token
sed -i 's/KITE_ACCESS_TOKEN=.*/KITE_ACCESS_TOKEN=\"YOUR_NEW_TOKEN\"/' /app/backend/.env

# Restart backend
sudo supervisorctl restart backend
```

## 📡 API Endpoints

### GET `/api/market-data`
Returns current market analysis snapshot

### WebSocket Connection
- **Path**: `/api/socket.io`
- **Event**: `market_update`
- **Frequency**: Every 3 seconds
- **Data**: Complete sector analysis with all stocks

## 🎬 Navigation Flow

```
Main Dashboard (/)
    ↓ (Click any sector histogram)
Sector Detail (/sector/:sectorName)
    ↓ (Click ← Back button)
Main Dashboard (/)
```

## 📝 Notes

- **Market Hours**: Works during live market hours when Kite API is active
- **Demo Mode**: Includes mock data generation for testing outside market hours
- **Live Updates**: Data refreshes automatically every 3 seconds
- **Responsive**: Works on desktop and tablets

## 🔮 Future Enhancements

- Historical data comparison
- Alert system for high R-Factor movements
- Intraday charts for individual stocks
- Export functionality
- Watchlist feature
- Options flow analysis
- FII/DII data integration
- Sector comparison charts
- Custom timeframe selection

## 🎯 Use Cases

1. **Day Trading**: Identify sectors with strong momentum
2. **Swing Trading**: Track institutional money flow via R-Factor
3. **Portfolio Management**: Monitor sector rotation patterns
4. **Risk Management**: Identify sectors under selling pressure
5. **Market Analysis**: Compare relative strength across sectors

---

Built with ❤️ using Kite Connect API for live market data.

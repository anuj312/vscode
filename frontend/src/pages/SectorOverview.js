import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const SOCKET_PATH = '/api/socket.io';

const SectorOverview = () => {
  const [marketData, setMarketData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    socketRef.current = io(BACKEND_URL, { 
      path: SOCKET_PATH,
      transports: ['websocket', 'polling']
    });

    socketRef.current.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    socketRef.current.on('market_update', (data) => {
      setMarketData(data);
    });

    return () => {
      if (socketRef.current?.connected) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const handleSectorClick = (sectorName) => {
    navigate(`/sector/${sectorName}`);
  };

  const getBarHeight = (netPressure, maxPressure) => {
    const normalizedHeight = (Math.abs(netPressure) / maxPressure) * 100;
    return Math.max(normalizedHeight, 5); // Minimum 5% height
  };

  const renderHistograms = () => {
    if (!marketData?.sectors) return null;

    const sectors = Object.values(marketData.sectors);
    const maxPressure = Math.max(...sectors.map(s => Math.abs(s.net_pressure)), 1);

    return sectors.map((sector) => {
      const isBuying = sector.net_pressure >= 0;
      const barHeight = getBarHeight(sector.net_pressure, maxPressure);

      return (
        <div 
          key={sector.sector} 
          className="histogram-container"
          onClick={() => handleSectorClick(sector.sector)}
          data-testid={`histogram-${sector.sector}`}
        >
          <div className="histogram-bar-wrapper">
            <div 
              className={`histogram-bar ${isBuying ? 'buying' : 'selling'}`}
              style={{ height: `${barHeight}%` }}
              data-testid={`histogram-bar-${sector.sector}`}
            >
              <div className="bar-value">
                {isBuying ? '+' : ''}{sector.net_pressure.toFixed(1)}
              </div>
            </div>
          </div>
          <div className="histogram-label">
            <div className="sector-name-label">{sector.sector}</div>
            <div className="stock-count-label">{sector.stock_count} stocks</div>
          </div>
          <div className="histogram-details">
            <div className="detail-item buying-detail">
              <span className="detail-icon">▲</span>
              <span>{sector.total_buying.toFixed(1)}</span>
            </div>
            <div className="detail-item selling-detail">
              <span className="detail-icon">▼</span>
              <span>{sector.total_selling.toFixed(1)}</span>
            </div>
          </div>
        </div>
      );
    });
  };

  if (!marketData) {
    return (
      <div className="trading-dashboard">
        <div className="loading" data-testid="loading-indicator">Connecting to market data</div>
      </div>
    );
  }

  return (
    <div className="trading-dashboard" data-testid="trading-dashboard">
      <div className="dashboard-header">
        <div className="header-title">
          <h1>LIVE SECTOR ANALYSIS</h1>
          <p className="subtitle">Click on any sector to view detailed stock analysis</p>
        </div>
        <div className="status-indicator" data-testid="connection-status">
          <div className="status-dot"></div>
          <span>{isConnected ? 'LIVE' : 'DISCONNECTED'}</span>
        </div>
      </div>

      <div className="histogram-section">
        <div className="section-header">
          <h2 className="section-title">Sector Pressure Histogram</h2>
          <div className="legend">
            <div className="legend-item">
              <span className="legend-color buying"></span>
              <span>Net Buying</span>
            </div>
            <div className="legend-item">
              <span className="legend-color selling"></span>
              <span>Net Selling</span>
            </div>
          </div>
        </div>
        <div className="histograms-grid" data-testid="histograms-grid">
          {renderHistograms()}
        </div>
      </div>

      <div className="top-movers-section">
        <div className="movers-grid">
          <div className="movers-card">
            <h3 className="movers-title">🔥 TOP 5 UPSIDE</h3>
            <div className="movers-list">
              {marketData.top_upside?.slice(0, 5).map((stock, idx) => (
                <div key={idx} className="mover-item" data-testid={`top-upside-${stock.symbol}`}>
                  <div className="mover-rank">#{idx + 1}</div>
                  <div className="mover-info">
                    <div className="mover-symbol">{stock.symbol}</div>
                    <div className="mover-sector">{stock.sector}</div>
                  </div>
                  <div className="mover-change positive">
                    +{stock.price_change_pct.toFixed(2)}%
                  </div>
                  <div className="mover-rfactor high">{stock.rfactor}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="movers-card">
            <h3 className="movers-title">❄️ TOP 5 DOWNSIDE</h3>
            <div className="movers-list">
              {marketData.top_downside?.slice(0, 5).map((stock, idx) => (
                <div key={idx} className="mover-item" data-testid={`top-downside-${stock.symbol}`}>
                  <div className="mover-rank">#{idx + 1}</div>
                  <div className="mover-info">
                    <div className="mover-symbol">{stock.symbol}</div>
                    <div className="mover-sector">{stock.sector}</div>
                  </div>
                  <div className="mover-change negative">
                    {stock.price_change_pct.toFixed(2)}%
                  </div>
                  <div className="mover-rfactor high">{stock.rfactor}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SectorOverview;
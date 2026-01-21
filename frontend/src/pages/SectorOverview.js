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
    
    // Sort by avg_rfactor (highest to lowest)
    const sortedSectors = sectors.sort((a, b) => b.avg_rfactor - a.avg_rfactor);
    
    const maxPressure = Math.max(...sectors.map(s => Math.abs(s.net_pressure)), 1);

    return sortedSectors.map((sector, index) => {
      const isBuying = sector.net_pressure >= 0;
      const barWidth = (Math.abs(sector.net_pressure) / maxPressure) * 100;
      const normalizedWidth = Math.max(barWidth, 5); // Minimum 5% width
      
      const getRFactorColorClass = (rfactor) => {
        if (rfactor >= 7) return 'rfactor-high';
        if (rfactor >= 4) return 'rfactor-medium';
        return 'rfactor-low';
      };

      return (
        <div 
          key={sector.sector} 
          className="histogram-row"
          onClick={() => handleSectorClick(sector.sector)}
          data-testid={`histogram-${sector.sector}`}
        >
          <div className="histogram-rank">
            <span className={index < 3 ? 'rank-top' : 'rank-normal'}>#{index + 1}</span>
          </div>
          <div className="histogram-info">
            <div className="sector-name-label">{sector.sector}</div>
            <div className="stock-count-label">{sector.stock_count} stocks • R-Factor: <span className={getRFactorColorClass(sector.avg_rfactor)}>{sector.avg_rfactor.toFixed(1)}</span></div>
          </div>
          <div className="histogram-bar-horizontal-wrapper">
            <div 
              className={`histogram-bar-horizontal ${isBuying ? 'buying' : 'selling'}`}
              style={{ width: `${normalizedWidth}%` }}
              data-testid={`histogram-bar-${sector.sector}`}
            >
              <span className="bar-value-horizontal">
                {isBuying ? '+' : ''}{sector.net_pressure.toFixed(1)}
              </span>
            </div>
          </div>
          <div className="histogram-metrics">
            <div className="metric-small buying-metric">
              <span className="metric-icon">▲</span>
              <span className="metric-text">{sector.total_buying.toFixed(1)}</span>
            </div>
            <div className="metric-small selling-metric">
              <span className="metric-icon">▼</span>
              <span className="metric-text">{sector.total_selling.toFixed(1)}</span>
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
        <div className="performance-title">
          <h1>LIVE SECTOR ANALYSIS</h1>
          <button className="view-toggle" onClick={() => navigate('/rfactor')}>
            Switch to Performance View
          </button>
          <p className="subtitle">Click on any sector to view detailed stock analysis</p>
        </div>
        <div className="status-indicator" data-testid="connection-status">
          <div className="status-dot"></div>
          <span>{isConnected ? 'LIVE' : 'DISCONNECTED'}</span>
        </div>
      </div>

      <div className="histogram-section">
        <div className="section-header">
          <h2 className="section-title">Sector Pressure Histogram (Sorted by R-Factor)</h2>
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
        <div className="histograms-horizontal-container" data-testid="histograms-grid">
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
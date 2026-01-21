import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const SOCKET_PATH = '/api/socket.io';

const SectorPerformance = () => {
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
      setIsConnected(true);
    });

    socketRef.current.on('disconnect', () => {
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

  const renderBars = () => {
    if (!marketData?.sectors) return null;

    const sectors = Object.values(marketData.sectors);
    
    // Calculate average percentage change for each sector
    const sectorsWithPerf = sectors.map(sector => {
      const avgChange = sector.stocks.reduce((sum, stock) => sum + stock.price_change_pct, 0) / sector.stocks.length;
      return {
        ...sector,
        avg_change_pct: avgChange
      };
    });

    // Sort by avg_rfactor (highest to lowest)
    const sortedSectors = sectorsWithPerf.sort((a, b) => b.avg_rfactor - a.avg_rfactor);
    
    // Find max absolute value for scaling
    const maxValue = Math.max(...sortedSectors.map(s => Math.abs(s.avg_change_pct)), 1);

    return sortedSectors.map((sector) => {
      const isPositive = sector.avg_change_pct >= 0;
      const barHeight = (Math.abs(sector.avg_change_pct) / maxValue) * 100;
      const normalizedHeight = Math.max(barHeight, 8); // Minimum 8% height

      return (
        <div 
          key={sector.sector} 
          className="performance-bar-container"
          onClick={() => handleSectorClick(sector.sector)}
          data-testid={`perf-bar-${sector.sector}`}
        >
          <div className="bar-value-top">
            {isPositive ? '+' : ''}{sector.avg_change_pct.toFixed(2)}%
          </div>
          <div className="bar-wrapper-vertical">
            <div 
              className={`performance-bar-vertical ${isPositive ? 'bar-positive' : 'bar-negative'}`}
              style={{ height: `${normalizedHeight}%` }}
            >
            </div>
          </div>
          <div className="bar-label-bottom">
            <div className="sector-label">{sector.sector}</div>
            <div className="rfactor-label">R: {sector.avg_rfactor.toFixed(1)}</div>
          </div>
        </div>
      );
    });
  };

  if (!marketData) {
    return (
      <div className="sector-performance-page">
        <div className="loading">Connecting to market data...</div>
      </div>
    );
  }

  return (
    <div className="sector-performance-page" data-testid="sector-performance-page">
      <div className="performance-header">
        <div className="performance-title">
          <h1>Sector Performance</h1>
          <button className="view-toggle" onClick={() => navigate('/')}>
            Switch to R-Factor View
          </button>
        </div>
        <div className={`status-badge ${isConnected ? 'status-online' : 'status-offline'}`}>
          {isConnected ? 'Online' : 'Offline'}
        </div>
      </div>

      <div className="bars-container">
        {renderBars()}
      </div>
    </div>
  );
};

export default SectorPerformance;

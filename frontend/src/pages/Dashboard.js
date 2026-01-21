import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const SOCKET_PATH = '/api/socket.io';

const Dashboard = () => {
  const [marketData, setMarketData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    // Initialize Socket.IO connection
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
      console.log('Received market update:', data);
      setMarketData(data);
    });

    // Cleanup
    return () => {
      if (socketRef.current?.connected) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const getRFactorClass = (rfactor) => {
    if (rfactor >= 7) return 'high';
    if (rfactor >= 4) return 'medium';
    return 'low';
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '0.00';
    return num.toFixed(2);
  };

  const renderSectorCards = () => {
    if (!marketData?.sectors) return null;

    const sectors = Object.values(marketData.sectors);
    
    return sectors.map((sector) => (
      <div key={sector.sector} className="sector-card" data-testid={`sector-card-${sector.sector}`}>
        <div className="sector-header">
          <div className="sector-name">{sector.sector}</div>
          <div className="sector-stocks-count">{sector.stock_count} stocks</div>
        </div>
        <div className="sector-metrics">
          <div className="metric">
            <div className="metric-label">BUYING</div>
            <div className="metric-value positive">+{formatNumber(sector.total_buying)}</div>
          </div>
          <div className="metric">
            <div className="metric-label">SELLING</div>
            <div className="metric-value negative">-{formatNumber(sector.total_selling)}</div>
          </div>
          <div className="metric" style={{ gridColumn: '1 / -1' }}>
            <div className="metric-label">NET PRESSURE</div>
            <div className={`metric-value ${sector.net_pressure >= 0 ? 'positive' : 'negative'}`}>
              {sector.net_pressure >= 0 ? '+' : ''}{formatNumber(sector.net_pressure)}
            </div>
          </div>
        </div>
      </div>
    ));
  };

  const renderStockTable = (stocks, title, type) => {
    if (!stocks || stocks.length === 0) {
      return (
        <div className="stocks-table-container">
          <h2 className="section-title">{title}</h2>
          <div className="no-data">No data available</div>
        </div>
      );
    }

    return (
      <div className="stocks-table-container">
        <h2 className="section-title">{title}</h2>
        <table className="stocks-table" data-testid={`${type}-stocks-table`}>
          <thead>
            <tr>
              <th>RANK</th>
              <th>SYMBOL</th>
              <th>SECTOR</th>
              <th>PRICE</th>
              <th>CHANGE</th>
              <th>CHANGE %</th>
              <th>VOLUME</th>
              <th>R-FACTOR</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock, index) => (
              <tr key={`${stock.symbol}-${index}`} data-testid={`stock-row-${stock.symbol}`}>
                <td>
                  <div style={{ 
                    fontWeight: 'bold', 
                    color: index < 3 ? '#3b82f6' : '#64748b' 
                  }}>
                    #{index + 1}
                  </div>
                </td>
                <td>
                  <div className="stock-symbol">{stock.symbol}</div>
                </td>
                <td>
                  <div className="stock-sector">{stock.sector}</div>
                </td>
                <td>
                  <div style={{ color: '#cbd5e1' }}>₹{formatNumber(stock.last_price)}</div>
                </td>
                <td>
                  <div className={`price-change ${stock.price_change >= 0 ? 'positive' : 'negative'}`}>
                    {stock.price_change >= 0 ? '▲' : '▼'} ₹{formatNumber(Math.abs(stock.price_change))}
                  </div>
                </td>
                <td>
                  <div className={`price-change ${stock.price_change_pct >= 0 ? 'positive' : 'negative'}`}>
                    {stock.price_change_pct >= 0 ? '+' : ''}{formatNumber(stock.price_change_pct)}%
                  </div>
                </td>
                <td>
                  <div style={{ color: '#94a3b8' }}>{stock.volume.toLocaleString()}</div>
                </td>
                <td>
                  <div className={`rfactor-badge ${getRFactorClass(stock.rfactor)}`} data-testid={`rfactor-${stock.symbol}`}>
                    {stock.rfactor}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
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
        </div>
        <div className="status-indicator" data-testid="connection-status">
          <div className="status-dot"></div>
          <span>{isConnected ? 'LIVE' : 'DISCONNECTED'}</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div>
          <h2 className="section-title">Sector Overview</h2>
          <div className="sector-grid">
            {renderSectorCards()}
          </div>
        </div>

        {renderStockTable(
          marketData.top_upside,
          'TOP 10 UPSIDE (BUYING PRESSURE)',
          'upside'
        )}

        {renderStockTable(
          marketData.top_downside,
          'TOP 10 DOWNSIDE (SELLING PRESSURE)',
          'downside'
        )}
      </div>
    </div>
  );
};

export default Dashboard;
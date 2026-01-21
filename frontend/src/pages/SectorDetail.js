import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const SOCKET_PATH = '/api/socket.io';

const SectorDetail = () => {
  const { sectorName } = useParams();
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

  const sectorData = marketData?.sectors?.[sectorName];

  const getRFactorClass = (rfactor) => {
    if (rfactor >= 7) return 'high';
    if (rfactor >= 4) return 'medium';
    return 'low';
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '0.00';
    return num.toFixed(2);
  };

  if (!marketData || !sectorData) {
    return (
      <div className="trading-dashboard">
        <div className="loading">Loading sector data...</div>
      </div>
    );
  }

  return (
    <div className="trading-dashboard" data-testid="sector-detail-page">
      <div className="dashboard-header">
        <div className="header-title">
          <button 
            className="back-button" 
            onClick={() => navigate('/')}
            data-testid="back-button"
          >
            ← Back
          </button>
          <div>
            <h1>{sectorName} SECTOR</h1>
            <p className="subtitle">{sectorData.stock_count} stocks • Real-time analysis</p>
          </div>
        </div>
        <div className="status-indicator">
          <div className="status-dot"></div>
          <span>{isConnected ? 'LIVE' : 'DISCONNECTED'}</span>
        </div>
      </div>

      <div className="sector-summary">
        <div className="summary-card buying-summary">
          <div className="summary-label">TOTAL BUYING</div>
          <div className="summary-value positive">+{formatNumber(sectorData.total_buying)}</div>
        </div>
        <div className="summary-card selling-summary">
          <div className="summary-label">TOTAL SELLING</div>
          <div className="summary-value negative">-{formatNumber(sectorData.total_selling)}</div>
        </div>
        <div className="summary-card pressure-summary">
          <div className="summary-label">NET PRESSURE</div>
          <div className={`summary-value ${sectorData.net_pressure >= 0 ? 'positive' : 'negative'}`}>
            {sectorData.net_pressure >= 0 ? '+' : ''}{formatNumber(sectorData.net_pressure)}
          </div>
        </div>
      </div>

      <div className="stocks-table-container">
        <h2 className="section-title">All Stocks in {sectorName}</h2>
        <table className="stocks-table" data-testid="sector-stocks-table">
          <thead>
            <tr>
              <th>RANK</th>
              <th>SYMBOL</th>
              <th>PRICE</th>
              <th>CHANGE</th>
              <th>CHANGE %</th>
              <th>VOLUME</th>
              <th>VOL SPIKE %</th>
              <th>R-FACTOR</th>
            </tr>
          </thead>
          <tbody>
            {sectorData.stocks
              .sort((a, b) => b.rfactor - a.rfactor)
              .map((stock, index) => (
                <tr key={stock.symbol} data-testid={`stock-row-${stock.symbol}`}>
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
                    <div className={`volume-spike ${stock.volume_spike_pct >= 100 ? 'spike-high' : stock.volume_spike_pct >= 50 ? 'spike-medium' : 'spike-normal'}`}>
                      {stock.volume_spike_pct >= 0 ? '+' : ''}{formatNumber(stock.volume_spike_pct)}%
                    </div>
                  </td>
                  <td>
                    <div className={`rfactor-badge ${getRFactorClass(stock.rfactor)}`}>
                      {stock.rfactor}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SectorDetail;
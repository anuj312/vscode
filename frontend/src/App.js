import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SectorOverview from './pages/SectorOverview';
import SectorDetail from './pages/SectorDetail';
import SectorPerformance from './pages/SectorPerformance';
import './App.css';

function App() {
  return (
    <div className="App dark">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SectorPerformance />} />
          <Route path="/rfactor" element={<SectorOverview />} />
          <Route path="/sector/:sectorName" element={<SectorDetail />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
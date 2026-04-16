import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './Layout/Layout';
import Dashboard from './Pages/Dashboard';
import SoldierRegistration from './Pages/SoldierRegistration';
import LiveTracking from './Pages/LiveTracking';
import Alerts from './Pages/Alerts';
import History from './Pages/History';
import Settings from './Pages/Settings';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/soldier-registration" element={<SoldierRegistration />} />
          <Route path="/live-tracking" element={<LiveTracking />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;

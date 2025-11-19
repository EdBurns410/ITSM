import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Landing } from './pages/Landing';
import { Survey } from './pages/Survey';
import { Dashboard } from './pages/Dashboard';
import { DiagnosticProvider } from './context/DiagnosticContext';

function App() {
  return (
    <DiagnosticProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/survey" element={<Survey />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </Layout>
      </Router>
    </DiagnosticProvider>
  );
}

export default App;
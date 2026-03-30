/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import FrontendPage from './pages/FrontendPage';
import BackendPage from './pages/BackendPage';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
        <Routes>
          <Route path="/" element={<FrontendPage />} />
          <Route path="/admin" element={<BackendPage />} />
        </Routes>
      </div>
      <Toaster />
    </Router>
  );
}

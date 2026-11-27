import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Conversation from './components/Conversation';
import MemoryLibrary from './components/MemoryLibrary';
import SourceViewer from './components/SourceViewer';
import Settings from './components/Settings';

export default function App() {
  return (
    <AppProvider>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/conversation" element={<Conversation />} />
            <Route path="/library" element={<MemoryLibrary />} />
            <Route path="/source/:docId" element={<SourceViewer />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </AppProvider>
  );
}

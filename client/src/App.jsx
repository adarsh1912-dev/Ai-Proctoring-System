import React, { useState } from 'react';
import ProctorCanvas from './components/ProctorCanvas';
import { ShieldAlert, ShieldCheck, Activity, Video } from 'lucide-react';

function App() {
  const [cvContext, setCVContext] = useState({ trustScore: 100, recentViolations: [] });

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-500/20 p-2 rounded-lg">
              <ShieldAlert className="w-6 h-6 text-indigo-400" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              AI Proctoring Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-gray-800 rounded-full px-4 py-1.5 border border-gray-700">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-medium text-gray-300">Live Session ID: EXAM-4829</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        {/* Left Column - Video Feed */}
        <div className="flex-1 space-y-6">
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Video className="w-5 h-5 text-gray-400" />
                Live Monitoring Feed
              </h2>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                WebGPU Accelerated
              </span>
            </div>
            
            <ProctorCanvas setCVContext={setCVContext} />
          </div>
        </div>

        {/* Right Column - Metrics & Logs */}
        <div className="lg:w-96 space-y-6">
          {/* Trust Score Card */}
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-gray-400" />
              Trust Score
            </h2>
            
            <div className="flex flex-col items-center justify-center p-6 border-2 border-gray-800 rounded-xl bg-gray-950/50">
              <div className={`text-6xl font-black mb-2 ${getScoreColor(cvContext.trustScore)} transition-colors duration-500`}>
                {cvContext.trustScore}%
              </div>
              <div className="text-sm text-gray-400 font-medium">Candidate Integrity</div>
            </div>
          </div>

          {/* Violation Logs Card */}
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 shadow-xl flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-gray-400" />
                Security Logs
              </h2>
              <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-md">
                {cvContext.recentViolations.length} Events
              </span>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {cvContext.recentViolations.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No violations detected.
                </div>
              ) : (
                cvContext.recentViolations.map((v, i) => (
                  <div key={i} className="flex flex-col gap-1 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="flex justify-between items-start">
                      <span className="font-semibold text-red-400 text-sm">{v.type} Context</span>
                      <span className="text-xs text-gray-500">{new Date(v.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <span className="text-xs text-red-300">
                      Unusual activity corresponding to {v.type.toLowerCase()} triggered the system. Points deducted.
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

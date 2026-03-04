import React, { useState, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { LineChart, Spectrogram } from './components/ChartContainer';
import { calculateStats, fft, stft, SignalStats } from './utils/signalProcessing';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Waves, BarChart3, LayoutGrid, FileDown } from 'lucide-react';

type Tab = 'time' | 'freq' | 'time-freq';

export default function App() {
  const [rawData, setRawData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [selectedColumn, setSelectedColumn] = useState<string>('');
  const [fs, setFs] = useState<number>(1000);
  const [windowSize, setWindowSize] = useState<number>(256);

  const handleFileUpload = (data: any[], cols: string[]) => {
    setRawData(data);
    setHeaders(cols);
    if (cols.length > 0) setSelectedColumn(cols[0]);
  };

  const signal = useMemo(() => {
    if (!selectedColumn || rawData.length === 0) return [];
    return rawData.map(row => Number(row[selectedColumn])).filter(v => !isNaN(v));
  }, [rawData, selectedColumn]);

  const stats = useMemo(() => calculateStats(signal), [signal]);

  const timeData = useMemo(() => {
    return signal.map((v, i) => ({ x: i / fs, y: v }));
  }, [signal, fs]);

  const freqData = useMemo(() => {
    if (signal.length === 0) return [];
    const { amp } = fft(signal);
    return amp.map((v, i) => ({ x: (i * fs) / (amp.length * 2), y: v }));
  }, [signal, fs]);

  const stftData = useMemo(() => {
    if (signal.length < windowSize) return null;
    return stft(signal, fs, windowSize);
  }, [signal, fs, windowSize]);

  const exportCSV = (data: { x: number; y: number }[], filename: string, xHeader: string, yHeader: string) => {
    const csvContent = [
      [xHeader, yHeader],
      ...data.map(d => [d.x, d.y])
    ].map(e => e.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex h-screen w-full bg-industrial-bg overflow-hidden">
      <Sidebar 
        onFileUpload={handleFileUpload}
        headers={headers}
        selectedColumn={selectedColumn}
        setSelectedColumn={setSelectedColumn}
        fs={fs}
        setFs={setFs}
        windowSize={windowSize}
        setWindowSize={setWindowSize}
      />

      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 border-b border-industrial-border flex items-center justify-between px-6 bg-industrial-panel/50 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Activity className="text-industrial-accent" size={20} />
            <h2 className="text-sm font-bold uppercase tracking-widest text-industrial-text">Signal Analysis Dashboard</h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] text-industrial-text-muted uppercase tracking-tighter">Status</p>
              <p className="text-xs font-mono text-industrial-success">System Ready</p>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          {signal.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-industrial-text-muted">
              <LayoutGrid size={64} className="mb-4 opacity-20" />
              <p className="text-lg font-light">Upload a file to begin analysis</p>
              <p className="text-sm opacity-50">Supports Excel (.xlsx) and CSV formats</p>
            </div>
          ) : (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Stats Bar */}
              <div className="grid grid-cols-4 gap-4">
                {[
                  { label: 'Mean Value', value: stats.mean.toFixed(4), unit: 'V' },
                  { label: 'Std Deviation', value: stats.std.toFixed(4), unit: 'σ' },
                  { label: 'Peak Amplitude', value: stats.peak.toFixed(4), unit: 'V' },
                  { label: 'RMS Value', value: stats.rms.toFixed(4), unit: 'Vrms' },
                ].map((stat, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={stat.label} 
                    className="bg-industrial-panel p-4 rounded-xl border border-industrial-border shadow-lg"
                  >
                    <p className="text-[9px] text-industrial-text-muted uppercase font-bold tracking-widest mb-1">{stat.label}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-mono text-industrial-accent">{stat.value}</span>
                      <span className="text-[10px] text-industrial-text-muted">{stat.unit}</span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* All Charts Simultaneously */}
              <div className="grid grid-cols-1 gap-6">
                {/* Time Domain */}
                <div className="bg-industrial-panel p-6 rounded-2xl border border-industrial-border shadow-xl relative group">
                  <button 
                    onClick={() => exportCSV(timeData, "time_domain_data.csv", "Time (s)", "Amplitude")}
                    className="absolute top-6 right-16 p-2 bg-industrial-bg border border-industrial-border rounded-lg text-industrial-text-muted hover:text-industrial-accent hover:border-industrial-accent transition-all opacity-0 group-hover:opacity-100 z-20 flex items-center gap-2 text-[10px] uppercase tracking-wider"
                    title="Export CSV"
                  >
                    <FileDown size={14} /> Export CSV
                  </button>
                  <LineChart 
                    id="time-chart"
                    data={timeData} 
                    title="Time Domain Waveform" 
                    xLabel="Time (s)" 
                    yLabel="Amplitude" 
                    color="#00e5ff"
                  />
                </div>

                {/* Frequency Domain */}
                <div className="bg-industrial-panel p-6 rounded-2xl border border-industrial-border shadow-xl relative group">
                  <button 
                    onClick={() => exportCSV(freqData, "frequency_domain_data.csv", "Frequency (Hz)", "Magnitude")}
                    className="absolute top-6 right-16 p-2 bg-industrial-bg border border-industrial-border rounded-lg text-industrial-text-muted hover:text-industrial-accent hover:border-industrial-accent transition-all opacity-0 group-hover:opacity-100 z-20 flex items-center gap-2 text-[10px] uppercase tracking-wider"
                    title="Export CSV"
                  >
                    <FileDown size={14} /> Export CSV
                  </button>
                  <LineChart 
                    id="freq-chart"
                    data={freqData} 
                    title="FFT Amplitude Spectrum" 
                    xLabel="Frequency (Hz)" 
                    yLabel="Magnitude" 
                    color="#39ff14"
                  />
                </div>

                {/* Time-Frequency Domain */}
                <div className="bg-industrial-panel p-6 rounded-2xl border border-industrial-border shadow-xl min-h-[400px]">
                  {stftData ? (
                    <Spectrogram 
                      time={stftData.time} 
                      freq={stftData.freq} 
                      magnitude={stftData.magnitude} 
                      title="Spectrogram (STFT)"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-industrial-text-muted">
                      Signal too short for STFT (min {windowSize} samples required)
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

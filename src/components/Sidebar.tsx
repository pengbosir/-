import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Settings, BarChart3, Activity, Waves, Info } from 'lucide-react';
import { motion } from 'motion/react';

interface SidebarProps {
  onFileUpload: (data: any[], headers: string[]) => void;
  headers: string[];
  selectedColumn: string;
  setSelectedColumn: (col: string) => void;
  fs: number;
  setFs: (fs: number) => void;
  windowSize: number;
  setWindowSize: (size: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  onFileUpload, 
  headers, 
  selectedColumn, 
  setSelectedColumn, 
  fs, 
  setFs,
  windowSize,
  setWindowSize
}) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      const cols = data.length > 0 ? Object.keys(data[0] as object) : [];
      onFileUpload(data, cols);
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="w-80 bg-industrial-panel border-r border-industrial-border flex flex-col h-full overflow-y-auto">
      <div className="p-6 border-b border-industrial-border">
        <h1 className="text-xl font-bold text-industrial-accent flex items-center gap-2">
          <Activity size={24} /> SignalPro
        </h1>
        <p className="text-xs text-industrial-text-muted mt-1 uppercase tracking-widest">Industrial Analyzer v1.0</p>
      </div>

      <div className="p-6 space-y-8">
        {/* File Upload */}
        <section>
          <label className="text-xs font-semibold text-industrial-text-muted uppercase mb-3 block tracking-wider">
            Data Source
          </label>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-industrial-border rounded-xl cursor-pointer hover:border-industrial-accent hover:bg-white/5 transition-all group">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <Upload className="w-8 h-8 mb-3 text-industrial-text-muted group-hover:text-industrial-accent transition-colors" />
              <p className="text-sm text-industrial-text-muted group-hover:text-industrial-text transition-colors">
                Upload XLSX / CSV
              </p>
            </div>
            <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={handleFileChange} />
          </label>
        </section>

        {/* Configuration */}
        <section className="space-y-4">
          <label className="text-xs font-semibold text-industrial-text-muted uppercase mb-3 block tracking-wider">
            Analysis Config
          </label>
          
          <div>
            <label className="text-sm text-industrial-text mb-2 block">Target Column</label>
            <select 
              value={selectedColumn}
              onChange={(e) => setSelectedColumn(e.target.value)}
              className="w-full bg-industrial-bg border border-industrial-border rounded-lg p-2 text-sm focus:outline-none focus:border-industrial-accent"
            >
              <option value="">Select a column...</option>
              {headers.map(h => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-industrial-text mb-2 block">Sampling Freq (Hz)</label>
            <div className="relative">
              <input 
                type="number" 
                value={fs}
                onChange={(e) => setFs(Number(e.target.value))}
                className="w-full bg-industrial-bg border border-industrial-border rounded-lg p-2 text-sm focus:outline-none focus:border-industrial-accent"
              />
              <Settings className="absolute right-3 top-2.5 text-industrial-text-muted" size={16} />
            </div>
          </div>

          <div>
            <label className="text-sm text-industrial-text mb-2 block">STFT Window Size</label>
            <div className="relative">
              <select 
                value={windowSize}
                onChange={(e) => setWindowSize(Number(e.target.value))}
                className="w-full bg-industrial-bg border border-industrial-border rounded-lg p-2 text-sm focus:outline-none focus:border-industrial-accent"
              >
                {[64, 128, 256, 512, 1024, 2048].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <Waves className="absolute right-3 top-2.5 text-industrial-text-muted" size={16} />
            </div>
          </div>
        </section>

        {/* Info */}
        <section className="bg-black/20 p-4 rounded-xl border border-industrial-border/50">
          <div className="flex items-start gap-3">
            <Info size={16} className="text-industrial-accent mt-0.5" />
            <p className="text-[11px] text-industrial-text-muted leading-relaxed">
              Ensure your data is numeric. The system automatically performs Hanning windowing for FFT and STFT analysis.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

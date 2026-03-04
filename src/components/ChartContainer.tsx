import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download, Maximize2, RefreshCw, ZoomIn } from 'lucide-react';

interface LineChartProps {
  data: { x: number; y: number }[];
  title: string;
  xLabel: string;
  yLabel: string;
  color?: string;
  id: string;
}

export const LineChart: React.FC<LineChartProps> = ({ 
  data, title, xLabel, yLabel, color = '#00e5ff', id
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoomState, setZoomState] = useState<d3.ZoomTransform | null>(null);

  const handleDownload = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement('canvas');
    const svgSize = svgRef.current.getBoundingClientRect();
    canvas.width = svgSize.width * 2; // Higher resolution
    canvas.height = svgSize.height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#1a1a1a'; // Background
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `${title.replace(/\s+/g, '_')}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 40, right: 30, bottom: 50, left: 60 };
    const width = svgRef.current.clientWidth - margin.left - margin.right;
    const height = svgRef.current.clientHeight - margin.top - margin.bottom;

    const xExtent = d3.extent(data, d => d.x) as [number, number];
    const yExtent = d3.extent(data, d => d.y) as [number, number];

    const x = d3.scaleLinear().domain(xExtent).range([0, width]);
    const y = d3.scaleLinear().domain(yExtent).range([height, 0]);

    if (zoomState) {
      x.domain(zoomState.rescaleX(x).domain());
      y.domain(zoomState.rescaleY(y).domain());
    }

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Clip path for zooming
    svg.append('defs').append('clipPath')
      .attr('id', `clip-${id}`)
      .append('rect')
      .attr('width', width)
      .attr('height', height);

    // Grid lines
    const xAxis = d3.axisBottom(x).tickSize(-height).tickFormat(() => '');
    const yAxis = d3.axisLeft(y).tickSize(-width).tickFormat(() => '');

    const gx = g.append('g').attr('class', 'grid').attr('transform', `translate(0,${height})`).call(xAxis);
    const gy = g.append('g').attr('class', 'grid').call(yAxis);

    gx.selectAll('.tick line').style('stroke', '#333').style('stroke-opacity', 0.2);
    gy.selectAll('.tick line').style('stroke', '#333').style('stroke-opacity', 0.2);

    // Axes
    const xAxisLabel = g.append('g').attr('transform', `translate(0,${height})`).call(d3.axisBottom(x).ticks(10));
    const yAxisLabel = g.append('g').call(d3.axisLeft(y).ticks(10));

    xAxisLabel.style('color', '#888');
    yAxisLabel.style('color', '#888');

    // Labels
    svg.append('text')
      .attr('x', width / 2 + margin.left)
      .attr('y', margin.top / 2)
      .attr('text-anchor', 'middle')
      .style('fill', '#e0e0e0')
      .style('font-weight', 'bold')
      .text(title);

    svg.append('text')
      .attr('x', width / 2 + margin.left)
      .attr('y', height + margin.top + 40)
      .attr('text-anchor', 'middle')
      .style('fill', '#888')
      .style('font-size', '12px')
      .text(xLabel);

    const line = d3.line<{ x: number; y: number }>()
      .x(d => x(d.x))
      .y(d => y(d.y));

    const path = g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', color)
      .attr('stroke-width', 1.5)
      .attr('clip-path', `url(#clip-${id})`)
      .attr('d', line);

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 20])
      .extent([[0, 0], [width, height]])
      .on('zoom', (event) => {
        const newTransform = event.transform;
        setZoomState(newTransform);
      });

    svg.call(zoom as any);

  }, [data, title, xLabel, yLabel, color, zoomState, id]);

  return (
    <div ref={containerRef} className="relative w-full h-full group">
      <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button 
          onClick={() => setZoomState(null)}
          className="p-2 bg-industrial-panel border border-industrial-border rounded-lg text-industrial-text-muted hover:text-industrial-accent hover:border-industrial-accent transition-all"
          title="Reset Zoom"
        >
          <RefreshCw size={14} />
        </button>
        <button 
          onClick={handleDownload}
          className="p-2 bg-industrial-panel border border-industrial-border rounded-lg text-industrial-text-muted hover:text-industrial-accent hover:border-industrial-accent transition-all"
          title="Download Image"
        >
          <Download size={14} />
        </button>
      </div>
      <svg ref={svgRef} className="w-full h-full min-h-[400px] cursor-crosshair" />
    </div>
  );
};

interface SpectrogramProps {
  time: number[];
  freq: number[];
  magnitude: number[][];
  title: string;
}

export const Spectrogram: React.FC<SpectrogramProps> = ({ time, freq, magnitude, title }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `${title.replace(/\s+/g, '_')}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  useEffect(() => {
    if (!canvasRef.current || magnitude.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const numTime = time.length;
    const numFreq = freq.length;

    const cellWidth = width / numTime;
    const cellHeight = height / numFreq;

    let maxMag = 0;
    for (let i = 0; i < numTime; i++) {
      for (let j = 0; j < numFreq; j++) {
        if (magnitude[i][j] > maxMag) maxMag = magnitude[i][j];
      }
    }

    const colorScale = d3.scaleSequential(d3.interpolateViridis).domain([0, maxMag]);

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < numTime; i++) {
      for (let j = 0; j < numFreq; j++) {
        const mag = magnitude[i][j];
        ctx.fillStyle = colorScale(mag);
        ctx.fillRect(i * cellWidth, height - (j + 1) * cellHeight, cellWidth + 1, cellHeight + 1);
      }
    }
  }, [time, freq, magnitude]);

  return (
    <div ref={containerRef} className="relative w-full h-full flex flex-col group">
      <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button 
          onClick={handleDownload}
          className="p-2 bg-industrial-panel border border-industrial-border rounded-lg text-industrial-text-muted hover:text-industrial-accent hover:border-industrial-accent transition-all"
          title="Download Image"
        >
          <Download size={14} />
        </button>
      </div>
      <div className="text-center font-bold text-industrial-text mb-2">{title}</div>
      <div className="flex-1 relative">
        <canvas ref={canvasRef} width={1600} height={800} className="w-full h-full bg-black rounded-xl border border-industrial-border" />
        <div className="absolute left-4 bottom-4 text-[10px] text-white/50 bg-black/50 px-2 py-1 rounded">Time (s)</div>
        <div className="absolute left-4 top-4 text-[10px] text-white/50 bg-black/50 px-2 py-1 rounded origin-top-left -rotate-90 translate-y-full">Freq (Hz)</div>
      </div>
    </div>
  );
};

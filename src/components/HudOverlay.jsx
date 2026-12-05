// UI Kontrol Futuristik & Info Panel Sensor
import React from 'react';
import { Compass, RotateCw, Layers, Activity, Radio, ShieldCheck, X } from 'lucide-react';

export default function HudOverlay({
  featureCount,
  isAutoRotate,
  onToggleAutoRotate,
  showOverlays,
  onToggleOverlays,
  onResetCamera,
  selectedSensor,
  onCloseSensor,
  hoveredIsland,
}) {
  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-5">
      {/* TOP BAR: Header Command Center & Status Sistem */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#060e1a]/85 border border-cyan-500/30 backdrop-blur-md px-4 py-3 rounded-lg shadow-[0_0_25px_rgba(0,212,255,0.12)]">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono tracking-[0.2em] text-cyan-400 uppercase">
              SG-URBAN DIGITAL TWIN // v4.2
            </span>
          </div>
          <h1 className="text-lg font-bold tracking-wide text-white mt-0.5">
            SINGAPORE SMART CITY COMMAND
          </h1>
          <div className="flex items-center gap-4 mt-2 text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> POLYGONS: {featureCount} ISLANDS
            </span>
            <span>DATUM: WGS84 / SVY21 READY</span>
          </div>
        </div>

        {/* Indikator Wilayah Hover (Dinamis saat kursor menyentuh daratan/pulau) */}
        {hoveredIsland && (
          <div className="hidden md:flex items-center gap-2 bg-[#060e1a]/90 border border-emerald-400/40 backdrop-blur-md px-3.5 py-2 rounded-md text-xs font-mono text-emerald-300">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>SECTOR: {hoveredIsland.name}</span>
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Legenda Telemetri, Card Detail Sensor, & Floating Controls */}
      <div className="flex flex-col md:flex-row items-end justify-between gap-4">
        {/* Kiri Bawah: Status Traffic & Sensor Selected Card */}
        <div className="flex flex-col gap-3 pointer-events-auto max-w-sm w-full">
          {selectedSensor && (
            <div className="bg-[#071324]/95 border border-cyan-400/60 backdrop-blur-xl p-4 rounded-lg shadow-[0_0_30px_rgba(0,212,255,0.2)] animate-fade-in">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                    {selectedSensor.code} • {selectedSensor.metrics.status}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-1.5">{selectedSensor.name}</h3>
                  <p className="text-xs text-slate-400">{selectedSensor.category}</p>
                </div>
                <button
                  onClick={onCloseSensor}
                  className="text-slate-400 hover:text-white p-1 rounded hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">GRID LOAD</div>
                  <div className="text-cyan-300 font-semibold">{selectedSensor.metrics.load}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">AIR INDEX</div>
                  <div className="text-emerald-400 font-semibold">{selectedSensor.metrics.aqi}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">COORDS</div>
                  <div className="text-slate-300 text-[10px]">
                    {selectedSensor.coordinates[1].toFixed(3)}°N
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Legenda Jaringan Jalan Tol */}
          <div className="bg-[#060e1a]/85 border border-slate-800/90 backdrop-blur-md px-3.5 py-2.5 rounded-lg flex items-center justify-between text-[11px] font-mono text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Activity className="w-3.5 h-3.5 text-cyan-400" /> EXPRESSWAYS:
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-[#00ff66] shadow-[0_0_8px_#00ff66]" />
                OPTIMAL
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1 rounded-full bg-[#ff2a55] shadow-[0_0_8px_#ff2a55]" />
                CONGESTED
              </span>
            </div>
          </div>
        </div>

        {/* Kanan Bawah: Minimalist Floating HUD Controls */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#060e1a]/90 border border-cyan-500/35 backdrop-blur-md p-1.5 rounded-xl shadow-2xl">
          <button
            onClick={onResetCamera}
            title="Reset Camera View"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono text-slate-200 hover:text-cyan-300 hover:bg-cyan-500/15 transition-all"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>RESET VIEW</span>
          </button>

          <div className="w-px h-5 bg-slate-800" />

          <button
            onClick={onToggleAutoRotate}
            title="Toggle 360° Auto-Rotate"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono transition-all ${
              isAutoRotate
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-[0_0_15px_rgba(0,255,136,0.2)]'
                : 'text-slate-200 hover:text-emerald-300 hover:bg-emerald-500/10'
            }`}
          >
            <RotateCw className={`w-4 h-4 ${isAutoRotate ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
            <span>ORBIT: {isAutoRotate ? 'ON' : 'OFF'}</span>
          </button>

          <div className="w-px h-5 bg-slate-800" />

          <button
            onClick={onToggleOverlays}
            title="Toggle Traffic & Sensor Layers"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono transition-all ${
              showOverlays
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`}
          >
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>OVERLAYS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
// Layout utama & state management HUD
import React, { useEffect, useState } from 'react';
import CommandMap3D from './components/CommandMap3D';
import HudOverlay from './components/HudOverlay';
import { loadSingaporeGeoJson } from './utils/geoParser';

export default function App() {
  const [geoJsonData, setGeoJsonData] = useState(null);
  const [error, setError] = useState(null);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [showOverlays, setShowOverlays] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [selectedSensor, setSelectedSensor] = useState(null);
  const [hoveredIsland, setHoveredIsland] = useState(null);

  useEffect(() => {
    loadSingaporeGeoJson('/NationalMapPolygon.geojson')
      .then((data) => setGeoJsonData(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="relative w-screen h-screen bg-[#040911] overflow-hidden">
      {error && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#040911]/95 p-6">
          <div className="max-w-md bg-red-950/50 border border-red-500/50 text-red-200 p-5 rounded-lg font-mono text-xs">
            <div className="font-bold text-sm text-red-400 mb-1">GEOSPATIAL DATA ERROR</div>
            <p>{error}</p>
            <p className="mt-2 text-slate-400">
              Pastikan file <code>National Map Polygon.geojson</code> berada di dalam folder{' '}
              <code>public/</code>.
            </p>
          </div>
        </div>
      )}

      <CommandMap3D
        geoJsonData={geoJsonData}
        isAutoRotate={isAutoRotate}
        showOverlays={showOverlays}
        resetSignal={resetSignal}
        selectedSensor={selectedSensor}
        onSelectSensor={setSelectedSensor}
        onHoverIsland={setHoveredIsland}
      />

      <HudOverlay
        featureCount={geoJsonData?.features?.length || 0}
        isAutoRotate={isAutoRotate}
        onToggleAutoRotate={() => setIsAutoRotate((prev) => !prev)}
        showOverlays={showOverlays}
        onToggleOverlays={() => setShowOverlays((prev) => !prev)}
        onResetCamera={() => {
          setIsAutoRotate(false);
          setSelectedSensor(null);
          setResetSignal((prev) => prev + 1);
        }}
        selectedSensor={selectedSensor}
        onCloseSensor={() => setSelectedSensor(null)}
        hoveredIsland={hoveredIsland}
      />
    </main>
  );
}
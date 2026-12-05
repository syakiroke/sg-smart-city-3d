// Komponen utama deck.gl + MapLibre 3D
import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapboxOverlay } from '@deck.gl/mapbox';
import { GeoJsonLayer, PathLayer, ColumnLayer, ScatterplotLayer, LineLayer } from '@deck.gl/layers';
import { AmbientLight, DirectionalLight, LightingEffect, WebMercatorViewport } from '@deck.gl/core';
import {
  EXPRESSWAY_NETWORK,
  ISLAND_EXTRUSION_HEIGHT,
  STRATEGIC_SENSORS,
} from '../data/mockCityTelemetry';

export const INITIAL_VIEW_STATE = {
  longitude: 103.8198,
  latitude: 1.3521,
  zoom: 10.8,
  pitch: 55,
  bearing: -15,
};

// Style MapLibre kosong (0 basemap tiles) untuk efek Floating Island di ruang gelap
const EMPTY_DARK_STYLE = {
  version: 8,
  sources: {},
  layers: [],
};

// Konfigurasi Pencahayaan Directional 3D agar bevel dan sisi blok daratan tegas
const lightingEffect = new LightingEffect({
  ambientLight: new AmbientLight({
    color: [180, 210, 240],
    intensity: 1.35,
  }),
  dirLightTop: new DirectionalLight({
    color: [220, 245, 255],
    intensity: 2.2,
    direction: [-1.5, -2.0, -3.5],
  }),
  dirLightRim: new DirectionalLight({
    color: [0, 255, 170],
    intensity: 1.1,
    direction: [2.0, 1.5, -1.5],
  }),
});

export default function CommandMap3D({
  geoJsonData,
  isAutoRotate,
  showOverlays,
  resetSignal,
  selectedSensor,
  onSelectSensor,
  onHoverIsland,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const deckOverlayRef = useRef(null);
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
  const [pulsePhase, setPulsePhase] = useState(0);

  // 1. Inisialisasi MapLibre GL JS & deck.gl Overlay
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: EMPTY_DARK_STYLE,
      center: [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude],
      zoom: INITIAL_VIEW_STATE.zoom,
      pitch: INITIAL_VIEW_STATE.pitch,
      bearing: INITIAL_VIEW_STATE.bearing,
      maxPitch: 75,
      antialias: true,
      attributionControl: false,
    });

    const overlay = new MapboxOverlay({
      interleaved: false,
      effects: [lightingEffect],
      layers: [],
    });

    map.addControl(overlay);

    const syncViewState = () => {
      const center = map.getCenter();
      setViewState({
        longitude: center.lng,
        latitude: center.lat,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
    };

    map.on('move', syncViewState);
    map.on('rotate', syncViewState);
    map.on('pitch', syncViewState);
    map.on('zoom', syncViewState);

    mapInstanceRef.current = map;
    deckOverlayRef.current = overlay;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      deckOverlayRef.current = null;
    };
  }, []);

  // 2. Animasi Auto-Rotate & Denyut Neon Sensor (60 FPS)
  useEffect(() => {
    let animFrameId;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      setPulsePhase((prev) => (prev + dt * 2.2) % (Math.PI * 2));

      if (isAutoRotate && mapInstanceRef.current) {
        const currentBearing = mapInstanceRef.current.getBearing();
        mapInstanceRef.current.setBearing((currentBearing + dt * 5.5) % 360);
      }

      animFrameId = requestAnimationFrame(animate);
    };

    animFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameId);
  }, [isAutoRotate]);

  // 3. Handler Reset Camera dengan transisi halus
  useEffect(() => {
    if (resetSignal === 0 || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo({
      center: [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude],
      zoom: INITIAL_VIEW_STATE.zoom,
      pitch: INITIAL_VIEW_STATE.pitch,
      bearing: INITIAL_VIEW_STATE.bearing,
      duration: 1400,
      essential: true,
    });
  }, [resetSignal]);

  // 4. Fokus Kamera saat Sensor Pin diklik
  useEffect(() => {
    if (!selectedSensor || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo({
      center: selectedSensor.coordinates,
      zoom: 12.1,
      pitch: 60,
      duration: 1100,
      essential: true,
    });
  }, [selectedSensor]);

  // 5. Susunan Layer 3D deck.gl
  const layers = useMemo(() => {
    if (!geoJsonData) return [];

    const pulseScale = 1 + Math.sin(pulsePhase) * 0.25;

    const baseLayers = [
      // LAYER 1: Blok Daratan 3D Singapura & Pulau Sekitar (Extruded Polygon)
      new GeoJsonLayer({
        id: 'sg-3d-landmass',
        data: geoJsonData,
        extruded: true,
        wireframe: false,
        filled: true,
        getElevation: ISLAND_EXTRUSION_HEIGHT,
        // Permukaan atas #182430 (24, 36, 48)
        getFillColor: [24, 36, 48, 255],
        material: {
          ambient: 0.45,
          diffuse: 0.75,
          shininess: 32,
          specularColor: [40, 80, 110],
        },
        pickable: true,
        autoHighlight: true,
        highlightColor: [0, 212, 255, 65],
        onHover: ({ object, x, y }) => {
          if (onHoverIsland) {
            onHoverIsland(object ? { name: object.properties?.NAME || 'SINGAPORE TERRITORY', x, y } : null);
          }
        },
      }),

      // LAYER 2: Sisi Bawah / Base Rim Gelap (#0c141d) & Wireframe Kontur Bawah
      new GeoJsonLayer({
        id: 'sg-base-dark-rim',
        data: geoJsonData,
        stroked: true,
        filled: false,
        extruded: true,
        wireframe: true,
        getElevation: ISLAND_EXTRUSION_HEIGHT,
        getLineColor: [12, 20, 29, 255],
        lineWidthMinPixels: 1,
      }),

      // LAYER 3A: Glowing Neon Border - Outer Halo (Toska #00d4ff lebar & transparan)
      new GeoJsonLayer({
        id: 'sg-neon-border-outer-glow',
        data: geoJsonData,
        stroked: true,
        filled: false,
        extruded: false,
        getLineColor: [0, 212, 255, 55],
        getLineWidth: 260,
        lineWidthUnits: 'meters',
        lineWidthMinPixels: 5,
        lineJointRounded: true,
        // Elevasi sedikit di dasar & puncak blok untuk efek aura pantai
        modelMatrix: [
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          0, 0, 8, 1,
        ],
      }),

      // LAYER 3B: Glowing Neon Border - Mid Glow (Hijau Neon #00ff88 medium)
      new GeoJsonLayer({
        id: 'sg-neon-border-mid-glow',
        data: geoJsonData,
        stroked: true,
        filled: false,
        extruded: false,
        getLineColor: [0, 255, 136, 130],
        getLineWidth: 110,
        lineWidthUnits: 'meters',
        lineWidthMinPixels: 2.5,
        lineJointRounded: true,
        modelMatrix: [
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          0, 0, ISLAND_EXTRUSION_HEIGHT + 2, 1,
        ],
      }),

      // LAYER 3C: Glowing Neon Border - Core Sharp Line (Garis tepi tajam di puncak pulau)
      new GeoJsonLayer({
        id: 'sg-neon-border-core',
        data: geoJsonData,
        stroked: true,
        filled: false,
        extruded: false,
        getLineColor: [140, 255, 220, 245],
        getLineWidth: 35,
        lineWidthUnits: 'meters',
        lineWidthMinPixels: 1.5,
        lineJointRounded: true,
        modelMatrix: [
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          0, 0, ISLAND_EXTRUSION_HEIGHT + 4, 1,
        ],
      }),
    ];

    if (!showOverlays) return baseLayers;

    // LAYER 4: Simulasi Jaringan Jalan Tol Utama (Smooth #00ff66 vs Congested #ff2a55)
    const trafficGlowLayer = new PathLayer({
      id: 'sg-expressway-glow',
      data: EXPRESSWAY_NETWORK,
      getPath: (d) => d.path,
      getColor: (d) => (d.status === 'congested' ? [255, 42, 85, 70] : [0, 255, 102, 65]),
      getWidth: 240,
      widthUnits: 'meters',
      widthMinPixels: 5,
      rounded: true,
    });

    const trafficCoreLayer = new PathLayer({
      id: 'sg-expressway-core',
      data: EXPRESSWAY_NETWORK,
      getPath: (d) => d.path,
      getColor: (d) => (d.status === 'congested' ? [255, 42, 85, 255] : [0, 255, 102, 240]),
      getWidth: 85,
      widthUnits: 'meters',
      widthMinPixels: 2.2,
      rounded: true,
      pickable: true,
    });

    // LAYER 5: 3D Floating Pin / Tiang Cahaya Vertikal & Beacon di atas koordinat strategis
    const sensorPillarLayer = new LineLayer({
      id: 'sg-sensor-pillars',
      data: STRATEGIC_SENSORS,
      getSourcePosition: (d) => [...d.coordinates, ISLAND_EXTRUSION_HEIGHT + 10],
      getTargetPosition: (d) => [...d.coordinates, ISLAND_EXTRUSION_HEIGHT + 850],
      getColor: (d) => [...d.color, 210],
      getWidth: 2.5,
      widthUnits: 'pixels',
    });

    const sensorBaseRingLayer = new ScatterplotLayer({
      id: 'sg-sensor-pulse-rings',
      data: STRATEGIC_SENSORS,
      getPosition: (d) => [...d.coordinates, ISLAND_EXTRUSION_HEIGHT + 15],
      getFillColor: (d) => [...d.color, 45],
      getLineColor: (d) => [...d.color, 220],
      stroked: true,
      lineWidthMinPixels: 1.5,
      getRadius: 420 * pulseScale,
      radiusUnits: 'meters',
      updateTriggers: {
        getRadius: [pulseScale],
      },
    });

    const sensorHeadBeaconLayer = new ColumnLayer({
      id: 'sg-sensor-floating-heads',
      data: STRATEGIC_SENSORS,
      diskResolution: 6,
      radius: 140,
      extruded: true,
      elevationScale: 1,
      getPosition: (d) => [...d.coordinates, ISLAND_EXTRUSION_HEIGHT + 850],
      getElevation: 160,
      getFillColor: (d) =>
        selectedSensor?.id === d.id ? [255, 255, 255, 255] : [...d.color, 245],
      pickable: true,
      onClick: ({ object }) => {
        if (object && onSelectSensor) onSelectSensor(object);
      },
    });

    return [
      ...baseLayers,
      trafficGlowLayer,
      trafficCoreLayer,
      sensorPillarLayer,
      sensorBaseRingLayer,
      sensorHeadBeaconLayer,
    ];
  }, [geoJsonData, showOverlays, pulsePhase, selectedSensor, onSelectSensor, onHoverIsland]);

  // Update layers ke deck.gl secara reaktif tanpa me-remount WebGL context
  useEffect(() => {
    if (deckOverlayRef.current) {
      deckOverlayRef.current.setProps({ layers });
    }
  }, [layers]);

  // Proyeksi Koordinat 3D ke Layar 2D untuk Badge Label Sensor yang bisa diklik
  const projectedBadges = useMemo(() => {
    if (!showOverlays || !mapContainerRef.current) return [];
    const { clientWidth: width, clientHeight: height } = mapContainerRef.current;
    if (!width || !height) return [];

    const viewport = new WebMercatorViewport({
      ...viewState,
      width,
      height,
    });

    return STRATEGIC_SENSORS.map((sensor) => {
      const [x, y] = viewport.project([
        sensor.coordinates[0],
        sensor.coordinates[1],
        ISLAND_EXTRUSION_HEIGHT + 1040,
      ]);
      return { ...sensor, screenX: x, screenY: y };
    }).filter((b) => b.screenX > -100 && b.screenX < width + 100 && b.screenY > -50 && b.screenY < height + 50);
  }, [viewState, showOverlays]);

  return (
    <div className="relative w-full h-full sci-fi-atmosphere overflow-hidden">
      {/* Grid Latar Belakang Sci-Fi Halus */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0, 212, 255, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 212, 255, 0.12) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Kanvas Utama MapLibre + deck.gl */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating HTML Badges di atas 3D Pin */}
      {showOverlays &&
        projectedBadges.map((badge) => {
          const isSelected = selectedSensor?.id === badge.id;
          return (
            <button
              key={badge.id}
              onClick={() => onSelectSensor(isSelected ? null : badge)}
              style={{
                transform: `translate3d(${badge.screenX}px, ${badge.screenY}px, 0) translate(-50%, -100%)`,
              }}
              className={`absolute top-0 left-0 z-10 pointer-events-auto transition-colors duration-200 flex items-center gap-2 px-2.5 py-1 rounded border backdrop-blur-md text-left shadow-lg ${
                isSelected
                  ? 'bg-cyan-500/30 border-cyan-300 text-white shadow-cyan-500/30'
                  : 'bg-[#07111e]/85 border-emerald-400/50 text-slate-200 hover:border-cyan-400 hover:bg-[#0b1b2e]/95'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <div>
                <div className="text-[10px] font-mono tracking-wider text-cyan-300 leading-none">
                  {badge.code}
                </div>
                <div className="text-xs font-semibold tracking-tight whitespace-nowrap">
                  {badge.name}
                </div>
              </div>
            </button>
          );
        })}
    </div>
  );
}
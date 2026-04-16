import { useState, useEffect, useRef, useCallback } from 'react';
import {
  MdClose, MdRefresh, MdSignalWifi4Bar,
  MdWarning, MdSatellite, MdMap,
} from 'react-icons/md';
import { soldierData } from '../data';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SoldierLocation {
  id: string; name: string; rank: string; unit: string;
  latitude: number; longitude: number;
  status: 'safe' | 'alert'; pressure: number;
}
export interface LiveTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BASE_LAT = 13.0827;
const BASE_LNG = 80.2707;

const modalSeed = soldierData.map(() => ({
  lat: BASE_LAT + (Math.random() - 0.5) * 0.04,
  lng: BASE_LNG + (Math.random() - 0.5) * 0.04,
}));

// ─── Leaflet loader (shared singleton) ───────────────────────────────────────
let leafletReady = !!(window as any).L;
const lQueue: Array<() => void> = [];
function loadLeaflet(): Promise<void> {
  return new Promise((resolve) => {
    if ((window as any).L) { leafletReady = true; return resolve(); }
    lQueue.push(resolve);
    if (document.getElementById('leaflet-js')) return;
    const link = document.createElement('link');
    link.id = 'leaflet-css'; link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => { leafletReady = true; lQueue.forEach((cb) => cb()); lQueue.length = 0; };
    document.head.appendChild(script);
  });
}

function makeIcon(s: SoldierLocation, selected: boolean) {
  const L = (window as any).L;
  const color  = s.status === 'safe' ? '#22c55e' : '#ef4444';
  const border = selected ? '#fbbf24' : '#ffffff';
  const size   = selected ? 30 : 24;
  const glow   = s.status === 'alert'
    ? `box-shadow:0 0 14px ${color},0 2px 8px rgba(0,0,0,.6);`
    : 'box-shadow:0 2px 8px rgba(0,0,0,.5);';
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${color};border:3px solid ${border};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9px;color:#fff;font-weight:bold;${glow}">${s.id}</div>`,
    className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
  });
}

type TileMode = 'satellite' | 'street';

// ─── Map widget (resets fully each time modal opens) ─────────────────────────
function ModalLeafletMap({
  soldiers, selectedSoldier, onSelectSoldier,
}: {
  soldiers: SoldierLocation[];
  selectedSoldier: SoldierLocation | null;
  onSelectSoldier: (s: SoldierLocation | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<any>(null);
  const markersRef   = useRef<Map<string, any>>(new Map());
  const popupRef     = useRef<any>(null);
  const baseLayers   = useRef<{ satellite: any; street: any; roads: any }>({
    satellite: null, street: null, roads: null,
  });
  const [ready, setReady]       = useState(leafletReady);
  const [tileMode, setTileMode] = useState<TileMode>('satellite');

  useEffect(() => {
    if (leafletReady) { setReady(true); return; }
    loadLeaflet().then(() => setReady(true));
  }, []);

  // Init map once when ready
  useEffect(() => {
    if (!ready || !containerRef.current || mapRef.current) return;
    const L = (window as any).L;

    const map = L.map(containerRef.current, { center: [BASE_LAT, BASE_LNG], zoom: 14 });

    const satellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: '© Esri', maxZoom: 19 }
    );
    const roads = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, opacity: 0.8 }
    );
    const street = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      { attribution: '© OpenStreetMap contributors', maxZoom: 19 }
    );

    satellite.addTo(map);
    roads.addTo(map);
    baseLayers.current = { satellite, street, roads };
    mapRef.current = map;
    map.on('click', () => onSelectSoldier(null));
  }, [ready, onSelectSoldier]);

  // Tile mode toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const { satellite, street, roads } = baseLayers.current;
    if (tileMode === 'satellite') {
      if (!map.hasLayer(satellite)) { map.removeLayer(street); satellite.addTo(map); roads?.addTo(map); }
    } else {
      if (!map.hasLayer(street)) { map.removeLayer(satellite); roads && map.removeLayer(roads); street.addTo(map); }
    }
  }, [tileMode]);

  // Update markers
  useEffect(() => {
    if (!mapRef.current || !ready) return;
    soldiers.forEach((s) => {
      const isSelected = selectedSoldier?.id === s.id;
      const icon = makeIcon(s, isSelected);
      const existing = markersRef.current.get(s.id);
      if (existing) {
        existing.setLatLng([s.latitude, s.longitude]);
        existing.setIcon(icon);
      } else {
        const m = (window as any).L.marker([s.latitude, s.longitude], { icon })
          .addTo(mapRef.current)
          .on('click', (e: any) => { e.originalEvent?.stopPropagation(); onSelectSoldier(s); });
        markersRef.current.set(s.id, m);
      }
    });
  }, [soldiers, selectedSoldier, ready, onSelectSoldier]);

  // Popup on selection
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const L = (window as any).L;
    if (popupRef.current) { map.closePopup(popupRef.current); popupRef.current = null; }
    if (!selectedSoldier) return;
    const color = selectedSoldier.status === 'safe' ? '#22c55e' : '#ef4444';
    const p = L.popup({ offset: [0, -16] })
      .setLatLng([selectedSoldier.latitude, selectedSoldier.longitude])
      .setContent(`
        <div style="background:#1e1b4b;color:#e2e8f0;padding:10px 14px;border-radius:10px;min-width:170px;font-family:monospace;">
          <b style="color:#c084fc;font-size:13px;">${selectedSoldier.name}</b><br/>
          <span style="color:#94a3b8;font-size:10px;">${selectedSoldier.rank} · ${selectedSoldier.unit}</span><br/>
          <span style="color:#67e8f9;font-size:10px;">${selectedSoldier.latitude.toFixed(5)}, ${selectedSoldier.longitude.toFixed(5)}</span><br/>
          <b style="color:${color};font-size:12px;">${selectedSoldier.status.toUpperCase()} — ${selectedSoldier.pressure} kPa</b>
        </div>
      `)
      .openOn(map);
    popupRef.current = p;
    map.panTo([selectedSoldier.latitude, selectedSoldier.longitude]);
  }, [selectedSoldier, ready]);

  // Destroy on unmount
  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      {!ready && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1a1a2e]">
          <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-2" />
          <p className="text-purple-300 text-xs font-mono">Loading satellite map…</p>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />

      {/* Tile toggle */}
      <div className="absolute top-3 left-3 z-[1000] flex gap-1 bg-black/70 backdrop-blur p-1 rounded-lg border border-white/10">
        <button
          onClick={() => setTileMode('satellite')}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition-all ${tileMode === 'satellite' ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'}`}
        >
          <MdSatellite /> Satellite
        </button>
        <button
          onClick={() => setTileMode('street')}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition-all ${tileMode === 'street' ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'}`}
        >
          <MdMap /> Street
        </button>
      </div>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export default function LiveTrackingModal({ isOpen, onClose }: LiveTrackingModalProps) {
  const [soldiers, setSoldiers]       = useState<SoldierLocation[]>([]);
  const [selected, setSelected]       = useState<SoldierLocation | null>(null);
  const [tick, setTick]               = useState(0);
  const [isRefreshing, setRefreshing] = useState(false);

  const build = useCallback((): SoldierLocation[] =>
    soldierData.map((s, i) => ({
      id: s.id, name: s.name, rank: s.rank, unit: s.unit,
      latitude: modalSeed[i].lat, longitude: modalSeed[i].lng,
      status: s.status, pressure: s.pressure,
    })), []);

  useEffect(() => { setSoldiers(build()); }, [build]);

  useEffect(() => {
    if (!isOpen) return;
    const iv = setInterval(() => {
      modalSeed.forEach((p) => {
        p.lat += (Math.random() - 0.5) * 0.0004;
        p.lng += (Math.random() - 0.5) * 0.0004;
      });
      setSoldiers(build());
      setTick((t) => t + 1);
    }, 2000);
    return () => clearInterval(iv);
  }, [isOpen, build]);

  if (!isOpen) return null;

  const safe  = soldiers.filter((s) => s.status === 'safe').length;
  const alert = soldiers.filter((s) => s.status === 'alert').length;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0d0d1a] border border-purple-500/40 rounded-2xl shadow-[0_0_60px_rgba(139,92,246,0.2)] w-full max-w-5xl h-[620px] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex-shrink-0 flex justify-between items-center px-5 py-3 border-b border-purple-500/20">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-extrabold text-purple-200 font-mono tracking-wide">LIVE TRACKING MAP</h2>
              <p className="text-purple-500 text-[10px]">Satellite · Leaflet · Real-Time</p>
            </div>
            <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono px-2 py-0.5 rounded-lg">✓ {safe} SAFE</span>
            <span className="bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-mono px-2 py-0.5 rounded-lg">⚠ {alert} ALERT</span>
            <div className="flex items-center gap-1">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <MdSignalWifi4Bar className="text-emerald-400 text-xs" />
              <span className="text-emerald-300 text-[11px] font-mono">LIVE #{tick}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => { setRefreshing(true); await new Promise((r) => setTimeout(r, 800)); setRefreshing(false); }}
              className="p-2 bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 rounded-lg transition-all"
            >
              <MdRefresh className={`text-emerald-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={onClose} className="p-2 bg-red-500/10 hover:bg-red-500/30 border border-red-500/30 rounded-lg transition-all">
              <MdClose className="text-red-400 text-xl" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0">
          {/* Map — key forces full remount each open */}
          <div className="flex-1 relative">
            <ModalLeafletMap
              soldiers={soldiers}
              selectedSoldier={selected}
              onSelectSoldier={setSelected}
            />
          </div>

          {/* Sidebar */}
          <div className="w-52 flex-shrink-0 bg-black/30 border-l border-purple-500/20 overflow-y-auto p-3 flex flex-col gap-2">
            <p className="text-purple-400 text-[10px] font-mono uppercase tracking-widest flex-shrink-0">
              Soldiers ({soldiers.length})
            </p>
            {soldiers.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelected(s)}
                className={`w-full text-left p-2 rounded-xl border transition-all duration-200 ${
                  selected?.id === s.id
                    ? 'bg-yellow-500/15 border-yellow-400/60'
                    : s.status === 'safe'
                    ? 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
                    : 'bg-red-500/10 border-red-500/20 hover:bg-red-500/20'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-white font-bold text-xs">{s.name}</span>
                  {s.status === 'alert' && <MdWarning className="text-red-400 text-[10px]" />}
                </div>
                <p className="text-gray-500 text-[10px]">{s.rank} · {s.unit}</p>
                <p className="text-cyan-400 font-mono text-[9px] mt-0.5">
                  {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}
                </p>
                <p className={`text-[10px] font-semibold mt-0.5 ${s.status === 'safe' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {s.pressure} kPa
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

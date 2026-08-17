import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MdLocationOn, MdMyLocation, MdRefresh,
  MdSignalWifi4Bar, MdWarning, MdSatellite, MdMap, MdGpsFixed, MdGpsOff,
} from 'react-icons/md';
import { soldiersApi } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SoldierLocation {
  id: string; name: string; rank: string; unit: string;
  latitude: number; longitude: number;
  status: 'safe' | 'alert'; pressure: number;
}
interface UserLocation { lat: number; lng: number; accuracy: number; }

// ─── Constants ────────────────────────────────────────────────────────────────
const BASE_LAT = 13.0827;
const BASE_LNG = 80.2707;

// Seed positions are generated dynamically once soldiers load

// ─── Leaflet CDN loader ───────────────────────────────────────────────────────
let leafletReady = !!(window as any).L;
const leafletQueue: Array<() => void> = [];

function loadLeaflet(): Promise<void> {
  return new Promise((resolve) => {
    if ((window as any).L) { leafletReady = true; return resolve(); }
    leafletQueue.push(resolve);
    if (document.getElementById('leaflet-js')) return;
    const link = document.createElement('link');
    link.id = 'leaflet-css'; link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => {
      leafletReady = true;
      leafletQueue.forEach((cb) => cb());
      leafletQueue.length = 0;
    };
    document.head.appendChild(script);
  });
}

// ─── Soldier marker HTML ──────────────────────────────────────────────────────
function makeMarkerHtml(s: SoldierLocation, selected: boolean) {
  const color  = s.status === 'safe' ? '#22c55e' : '#ef4444';
  const border = selected ? '#fbbf24' : '#ffffff';
  const size   = selected ? 30 : 24;
  const glow   = s.status === 'alert'
    ? `box-shadow:0 0 14px ${color},0 2px 8px rgba(0,0,0,.6);`
    : 'box-shadow:0 2px 8px rgba(0,0,0,.5);';
  return `<div style="width:${size}px;height:${size}px;background:${color};border:3px solid ${border};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9px;color:#fff;font-weight:bold;${glow}">${s.id}</div>`;
}

// ─── "You are here" pulsing marker HTML ──────────────────────────────────────
const MY_LOCATION_HTML = `
  <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
    <div style="position:absolute;width:28px;height:28px;background:rgba(59,130,246,0.3);border-radius:50%;animation:pulse-ring 1.5s ease-out infinite;"></div>
    <div style="position:absolute;width:28px;height:28px;background:rgba(59,130,246,0.15);border-radius:50%;animation:pulse-ring 1.5s ease-out infinite 0.5s;"></div>
    <div style="width:16px;height:16px;background:#3b82f6;border:3px solid #ffffff;border-radius:50%;box-shadow:0 0 12px rgba(59,130,246,0.8),0 2px 8px rgba(0,0,0,0.5);z-index:1;"></div>
  </div>
`;

// Inject pulse keyframe once
if (!document.getElementById('pulse-style')) {
  const style = document.createElement('style');
  style.id = 'pulse-style';
  style.textContent = `
    @keyframes pulse-ring {
      0%   { transform: scale(0.5); opacity: 1; }
      100% { transform: scale(2.2); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}

type TileMode = 'satellite' | 'street';

// ─── LeafletMap Component ─────────────────────────────────────────────────────
function LeafletMap({
  soldiers, selectedSoldier, onSelectSoldier,
  userLocation, onCenterUser,
}: {
  soldiers: SoldierLocation[];
  selectedSoldier: SoldierLocation | null;
  onSelectSoldier: (s: SoldierLocation | null) => void;
  userLocation: UserLocation | null;
  onCenterUser: (map: any) => void;
}) {
  const containerRef   = useRef<HTMLDivElement>(null);
  const mapRef         = useRef<any>(null);
  const baseLayers     = useRef<{ satellite: any; street: any; roads: any }>({ satellite: null, street: null, roads: null });
  const markersRef     = useRef<Map<string, any>>(new Map());
  const userMarkerRef  = useRef<any>(null);
  const accuracyCircle = useRef<any>(null);
  const popupRef       = useRef<any>(null);
  const [ready, setReady]       = useState(leafletReady);
  const [tileMode, setTileMode] = useState<TileMode>('satellite');

  // Load Leaflet
  useEffect(() => {
    if (leafletReady) { setReady(true); return; }
    loadLeaflet().then(() => setReady(true));
  }, []);

  // Init map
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
      { attribution: '© OpenStreetMap', maxZoom: 19 }
    );

    satellite.addTo(map);
    roads.addTo(map);
    baseLayers.current = { satellite, street, roads };
    mapRef.current = map;
    onCenterUser(map);

    map.on('click', () => onSelectSoldier(null));
  }, [ready, onSelectSoldier, onCenterUser]);

  // Tile mode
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

  // Update/create user "live location" marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !userLocation) return;
    const L = (window as any).L;
    const latlng = [userLocation.lat, userLocation.lng];

    // Accuracy circle
    if (accuracyCircle.current) {
      accuracyCircle.current.setLatLng(latlng);
      accuracyCircle.current.setRadius(userLocation.accuracy);
    } else {
      accuracyCircle.current = L.circle(latlng, {
        radius: userLocation.accuracy,
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.1,
        weight: 1.5,
        dashArray: '4 4',
      }).addTo(map);
    }

    // "You are here" marker
    const icon = L.divIcon({ html: MY_LOCATION_HTML, className: '', iconSize: [28, 28], iconAnchor: [14, 14] });
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(latlng);
    } else {
      userMarkerRef.current = L.marker(latlng, { icon, zIndexOffset: 1000 })
        .addTo(map)
        .bindTooltip('📍 Your Live Location', { permanent: false, direction: 'top', className: 'leaflet-dark-tooltip' });
    }
  }, [userLocation, ready]);

  // Soldier markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const L = (window as any).L;
    soldiers.forEach((s) => {
      const isSelected = selectedSoldier?.id === s.id;
      const size = isSelected ? 30 : 24;
      const icon = L.divIcon({ html: makeMarkerHtml(s, isSelected), className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
      const existing = markersRef.current.get(s.id);
      if (existing) {
        existing.setLatLng([s.latitude, s.longitude]);
        existing.setIcon(icon);
      } else {
        const m = L.marker([s.latitude, s.longitude], { icon })
          .addTo(map)
          .on('click', (e: any) => { e.originalEvent?.stopPropagation(); onSelectSoldier(s); });
        markersRef.current.set(s.id, m);
      }
    });
  }, [soldiers, selectedSoldier, ready, onSelectSoldier]);

  // Popup for selected soldier
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const L = (window as any).L;
    if (popupRef.current) { map.closePopup(popupRef.current); popupRef.current = null; }
    if (!selectedSoldier) return;
    const color = selectedSoldier.status === 'safe' ? '#22c55e' : '#ef4444';
    popupRef.current = L.popup({ offset: [0, -16] })
      .setLatLng([selectedSoldier.latitude, selectedSoldier.longitude])
      .setContent(`
        <div style="background:#1e1b4b;color:#e2e8f0;padding:10px 14px;border-radius:10px;min-width:180px;font-family:monospace;">
          <b style="color:#c084fc;font-size:13px;">${selectedSoldier.name}</b><br/>
          <span style="color:#94a3b8;font-size:10px;">${selectedSoldier.rank} · ${selectedSoldier.unit}</span><br/>
          <span style="color:#67e8f9;font-size:10px;">${selectedSoldier.latitude.toFixed(5)}, ${selectedSoldier.longitude.toFixed(5)}</span><br/>
          <b style="color:${color};font-size:12px;">${selectedSoldier.status.toUpperCase()} — ${selectedSoldier.pressure} kPa</b>
        </div>
      `)
      .openOn(map);
    map.panTo([selectedSoldier.latitude, selectedSoldier.longitude]);
  }, [selectedSoldier, ready]);

  // Cleanup
  useEffect(() => {
    return () => { mapRef.current?.remove(); mapRef.current = null; markersRef.current.clear(); };
  }, []);

  return (
    <div className="relative w-full h-full">
      {!ready && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1a1a2e]">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-purple-300 text-sm font-mono">Loading satellite map…</p>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />

      {/* Tile toggle */}
      <div className="absolute top-3 left-3 z-[1000] flex gap-1 bg-black/70 backdrop-blur p-1 rounded-lg border border-white/10">
        <button onClick={() => setTileMode('satellite')}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-bold transition-all ${tileMode === 'satellite' ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'}`}>
          <MdSatellite /> Satellite
        </button>
        <button onClick={() => setTileMode('street')}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-bold transition-all ${tileMode === 'street' ? 'bg-purple-600 text-white' : 'text-gray-300 hover:text-white'}`}>
          <MdMap /> Street
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const LiveTracking: React.FC = () => {
  const [soldiers, setSoldiers]         = useState<SoldierLocation[]>([]);
  const [selected, setSelected]         = useState<SoldierLocation | null>(null);
  const [tick, setTick]                 = useState(0);
  const [isRefreshing, setRefreshing]   = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [gpsStatus, setGpsStatus]       = useState<'off' | 'waiting' | 'active' | 'denied'>('off');
  const [gpsError, setGpsError]         = useState<string | null>(null);
  const mapInstanceRef                  = useRef<any>(null);
  const watchIdRef                      = useRef<number | null>(null);
  const seedPositionsRef                = useRef<Array<{ lat: number; lng: number }>>([]);

  // ── Fetch soldiers from API ───────────────────────────────────────────────
  useEffect(() => {
    soldiersApi.getAll().then((res) => {
      const positions = res.data.map(() => ({
        lat: BASE_LAT + (Math.random() - 0.5) * 0.04,
        lng: BASE_LNG + (Math.random() - 0.5) * 0.04,
      }));
      seedPositionsRef.current = positions;
      setSoldiers(res.data.map((s, i) => ({
        id: s.soldierId || s._id,
        name: s.name,
        rank: s.rank,
        unit: s.unit,
        latitude: positions[i].lat,
        longitude: positions[i].lng,
        status: s.status,
        pressure: s.pressure,
      })));
    }).catch(() => {
      // Backend offline — show empty map
    });
  }, []);

  // Soldier animation every 2 s (animates existing soldiers)
  useEffect(() => {
    if (soldiers.length === 0) return;
    const iv = setInterval(() => {
      seedPositionsRef.current.forEach((p) => {
        p.lat += (Math.random() - 0.5) * 0.0004;
        p.lng += (Math.random() - 0.5) * 0.0004;
      });
      setSoldiers(prev => prev.map((s, i) => ({
        ...s,
        latitude: seedPositionsRef.current[i]?.lat ?? s.latitude,
        longitude: seedPositionsRef.current[i]?.lng ?? s.longitude,
      })));
      setTick((t) => t + 1);
    }, 2000);
    return () => clearInterval(iv);
  }, [soldiers.length]);

  // ── Start GPS watch ───────────────────────────────────────────────────────
  const startGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation not supported by this browser.');
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('waiting');
    setGpsError(null);

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsStatus('active');
      },
      (err) => {
        setGpsError(err.message);
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    watchIdRef.current = id;
  }, []);

  const stopGps = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setUserLocation(null);
    setGpsStatus('off');
  }, []);

  // Auto-start GPS on mount
  useEffect(() => {
    startGps();
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [startGps]);

  // Centre map on user when map is ready and we have a location
  const handleCenterUser = useCallback((map: any) => {
    mapInstanceRef.current = map;
    if (userLocation) {
      map.setView([userLocation.lat, userLocation.lng], 15);
    }
  }, [userLocation]);

  const centerOnMe = () => {
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 16);
    }
  };

  const safe  = soldiers.filter((s) => s.status === 'safe').length;
  const alert = soldiers.filter((s) => s.status === 'alert').length;

  return (
    <div className="w-full flex flex-col bg-[#0d0d1a]" style={{ height: '100vh' }}>

      {/* ── Header ── */}
      <div className="flex-shrink-0 px-6 pt-5 pb-3 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <MdLocationOn className="text-emerald-400 text-3xl" />
            Live Tracking
          </h1>
          <p className="text-purple-400 text-xs mt-0.5">
            Real-time satellite map · soldiers update every 2 s
          </p>
        </div>

        {/* Stats */}
        <div className="flex gap-2">
          {[
            { label: 'SAFE',  value: safe,            color: 'emerald' },
            { label: 'ALERT', value: alert,           color: 'red'     },
            { label: 'TOTAL', value: soldiers.length, color: 'purple'  },
          ].map(({ label, value, color }) => (
            <div key={label} className={`bg-${color}-500/10 border border-${color}-500/30 rounded-xl px-3 py-1.5 text-center`}>
              <p className={`text-xl font-bold text-${color}-400`}>{value}</p>
              <p className={`text-[10px] text-${color}-300 font-mono`}>{label}</p>
            </div>
          ))}
        </div>

        {/* Controls row */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* GPS toggle */}
          <button
            onClick={gpsStatus === 'active' || gpsStatus === 'waiting' ? stopGps : startGps}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
              gpsStatus === 'active'
                ? 'bg-blue-600/20 border-blue-500/50 text-blue-300 hover:bg-blue-600/30'
                : gpsStatus === 'waiting'
                ? 'bg-yellow-600/20 border-yellow-500/50 text-yellow-300 animate-pulse'
                : gpsStatus === 'denied'
                ? 'bg-red-600/20 border-red-500/50 text-red-300'
                : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {gpsStatus === 'active'   && <MdGpsFixed  className="text-blue-400 animate-pulse" />}
            {gpsStatus === 'waiting'  && <MdGpsFixed  className="text-yellow-400" />}
            {gpsStatus === 'denied'   && <MdGpsOff    className="text-red-400" />}
            {gpsStatus === 'off'      && <MdGpsFixed  className="text-gray-400" />}
            {gpsStatus === 'active'  ? 'GPS Active' :
             gpsStatus === 'waiting' ? 'Waiting…'  :
             gpsStatus === 'denied'  ? 'GPS Denied' : 'Enable GPS'}
          </button>

          {/* Center on me */}
          {gpsStatus === 'active' && (
            <button
              onClick={centerOnMe}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all"
            >
              <MdMyLocation /> Center on Me
            </button>
          )}

          {/* Refresh */}
          <button
            onClick={() => { setRefreshing(true); setTimeout(() => setRefreshing(false), 900); }}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all disabled:opacity-50"
          >
            <MdRefresh className={isRefreshing ? 'animate-spin' : ''} />
            Refresh
          </button>

          {/* Live indicator */}
          <div className="flex items-center gap-1.5 ml-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <MdSignalWifi4Bar className="text-emerald-400 text-sm" />
            <span className="text-emerald-300 text-xs font-mono">LIVE #{tick}</span>
          </div>
        </div>
      </div>

      {/* GPS error banner */}
      {gpsError && (
        <div className="mx-6 mb-2 flex-shrink-0 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2 text-red-300 text-xs font-mono flex items-center gap-2">
          <MdGpsOff className="text-red-400 flex-shrink-0" />
          {gpsError} — soldier simulated positions still shown.
        </div>
      )}

      {/* GPS active info */}
      {gpsStatus === 'active' && userLocation && (
        <div className="mx-6 mb-2 flex-shrink-0 bg-blue-500/10 border border-blue-500/30 rounded-lg px-4 py-2 text-blue-300 text-xs font-mono flex items-center gap-3">
          <MdGpsFixed className="text-blue-400 animate-pulse flex-shrink-0" />
          <span>
            📍 <b>Your Location:</b> {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
          </span>
          <span className="text-blue-400/70">± {userLocation.accuracy.toFixed(0)} m accuracy</span>
        </div>
      )}

      {/* ── Body ── */}
      <div className="flex-1 flex gap-4 px-6 pb-5 min-h-0">

        {/* Map */}
        <div className="flex-1 rounded-2xl overflow-hidden border border-purple-500/30 shadow-2xl relative">
          <LeafletMap
            soldiers={soldiers}
            selectedSoldier={selected}
            onSelectSoldier={setSelected}
            userLocation={userLocation}
            onCenterUser={handleCenterUser}
          />
        </div>

        {/* Sidebar */}
        <div className="w-60 flex-shrink-0 flex flex-col gap-2 overflow-y-auto pr-1">
          {/* User location card */}
          {userLocation && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 flex-shrink-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500" />
                </span>
                <p className="text-blue-300 font-bold text-xs font-mono">MY LIVE LOCATION</p>
              </div>
              <p className="text-cyan-400 font-mono text-[11px]">
                {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
              </p>
              <p className="text-blue-400/70 text-[10px] mt-0.5">± {userLocation.accuracy.toFixed(0)} m</p>
              <button onClick={centerOnMe}
                className="mt-2 w-full flex items-center justify-center gap-1 text-[11px] bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 rounded-lg py-1 transition-all">
                <MdMyLocation className="text-xs" /> Center Map
              </button>
            </div>
          )}

          <p className="text-purple-400 text-[11px] font-mono uppercase tracking-widest">
            Soldiers ({soldiers.length})
          </p>

          {soldiers.map((s) => (
            <button key={s.id} onClick={() => setSelected(s)}
              className={`w-full text-left p-3 rounded-xl border transition-all duration-200 ${
                selected?.id === s.id
                  ? 'bg-yellow-500/15 border-yellow-400/60'
                  : s.status === 'safe'
                  ? 'bg-emerald-500/10 border-emerald-500/25 hover:bg-emerald-500/20'
                  : 'bg-red-500/10 border-red-500/25 hover:bg-red-500/20'
              }`}>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-white font-bold text-sm">{s.name}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  s.status === 'safe' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                }`}>{s.status.toUpperCase()}</span>
              </div>
              <p className="text-gray-500 text-[11px]">{s.rank} · {s.unit}</p>
              <p className="text-cyan-400 font-mono text-[10px] mt-0.5">
                {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                {s.status === 'alert' && <MdWarning className="text-red-400 text-xs" />}
                <span className={`text-xs font-semibold ${s.status === 'safe' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {s.pressure} kPa
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LiveTracking;

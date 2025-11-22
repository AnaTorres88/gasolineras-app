// Importamos React y los hooks que vamos a usar
import React, { useEffect, useMemo, useRef, useState } from "react";

// Axios nos facilita hacer peticiones HTTP a la API REST
import axios from "axios";

// Importamos los componentes separados
import Chip from "./components/Chip";
import Section from "./components/Section";
import ResultCard from "./components/ResultCard";
import { haversineFormula } from "./utils";

// Importamos estilos globales
import "./App.css";
/**
 * Aplicación React para consultar precios de gasolineras en España
 */


// ====================== Tipos de combustible ======================

const FUEL_FIELDS = [
  { key: "Precio Gasolina 95 E5", label: "Gasolina 95 E5" },
  { key: "Precio Gasolina 95 E10", label: "Gasolina 95 E10" },
  { key: "Precio Gasolina 98 E5", label: "Gasolina 98 E5" },
  { key: "Precio Gasolina 98 E10", label: "Gasolina 98 E10" },
  { key: "Precio Gasoleo A", label: "Gasóleo A" },
  { key: "Precio Gasoleo B", label: "Gasóleo B" },
  { key: "Precio Gasoleo Premium", label: "Gasóleo Premium" },
  { key: "Precio GLP", label: "GLP" },
  { key: "Precio GNC", label: "GNC" },
  { key: "Precio GNL", label: "GNL" },
  { key: "Precio Hidrogeno", label: "Hidrógeno" },
];

// ====================== Componente principal ======================

export default function App() {
  // Estado: datos de estaciones
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Estado: posición del usuario
  const [lat, setLat] = useState(40.4168);
  const [lon, setLon] = useState(-3.7038);

  // Estado: filtros
  const [fuelKey, setFuelKey] = useState("Precio Gasolina 95 E5");
  const [radiusKm, setRadiusKm] = useState(10);
  const [mode, setMode] = useState("whitelist");
  const [brands, setBrands] = useState([]);
  const brandInputRef = useRef(null);

  // Estado: paginación
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Estado: ordenación
  const [sortBy, setSortBy] = useState("price");

  // ====================== Descarga de datos ======================
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const url =
          "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";
        const { data } = await axios.get(url, { responseType: "json" });

        const items = (data?.ListaEESSPrecio || []).map((raw, idx) => {
          const lat = parseFloat((raw["Latitud"] || "").replace(",", "."));
          const lon = parseFloat((raw["Longitud (WGS84)"] || "").replace(",", "."));
          return {
            id: `${raw["IDEESS"] || idx}`,
            brand: raw["Rótulo"]?.trim() || "",
            address: `${raw["Dirección"] || ""} ${raw["Localidad"] || ""}`.trim(),
            municipio: raw["Municipio"] || "",
            provincia: raw["Provincia"] || "",
            horario: raw["Horario"] || "",
            lat,
            lon,
            raw,
          };
        });
        setAll(items);
      } catch (e) {
        setError("Error al cargar datos. Intenta de nuevo.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ====================== Lista de marcas disponibles ======================
  const brandUniverse = useMemo(() => {
    const set = new Set(all.map((x) => x.brand).filter(Boolean));
    return Array.from(set).sort();
  }, [all]);

  // ====================== Calculamos distancia y precio ======================
  const enriched = useMemo(() => {
    return all.map((st) => {
      const distanceKm = haversineFormula(lat, lon, st.lat, st.lon);
      const priceRaw = st.raw?.[fuelKey];
      const price = priceRaw ? parseFloat((priceRaw + "").replace(",", ".")) : NaN;
      return { ...st, distanceKm, price };
    });
  }, [all, lat, lon, fuelKey]);

  // ====================== Filtro por marcas ======================
  const filteredByBrand = useMemo(() => {
    if (!brands.length) return enriched;
    const set = new Set(brands);
    return enriched.filter((s) => (mode === "whitelist" ? set.has(s.brand) : !set.has(s.brand)));
  }, [enriched, brands, mode]);

  // ====================== Filtro por radio ======================
  const withinRadius = useMemo(
    () => filteredByBrand.filter((s) => s.distanceKm <= radiusKm),
    [filteredByBrand, radiusKm]
  );

  // ====================== Estación más cercana ======================
  const nearest = useMemo(() => {
    return enriched.slice().sort((a, b) => a.distanceKm - b.distanceKm)[0] || null;
  }, [enriched]);

  // ====================== Más barata en el radio ======================
  const cheapestInRadius = useMemo(() => {
    const candidates = withinRadius.filter((s) => Number.isFinite(s.price));
    return candidates.slice().sort((a, b) => a.price - b.price)[0] || null;
  }, [withinRadius]);

  // ====================== Ordenación ======================
  const sorted = useMemo(() => {
    const arr = withinRadius.slice();
    if (sortBy === "distance") arr.sort((a, b) => a.distanceKm - b.distanceKm);
    else if (sortBy === "brand") arr.sort((a, b) => a.brand.localeCompare(b.brand));
    else arr.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
    return arr;
  }, [withinRadius, sortBy]);

  // ====================== Paginación ======================
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageItems = sorted.slice((page - 1) * pageSize, page * pageSize);

  // ====================== Funciones de acción ======================

  // Obtener ubicación del usuario
  const detectMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocalización no disponible.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLon(pos.coords.longitude);
      },
      (err) => {
        alert("No se pudo obtener tu ubicación: " + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Añadir marca a la lista
  const addBrand = () => {
    const v = brandInputRef.current?.value?.trim();
    if (!v) return;
    setBrands((prev) => (prev.includes(v) ? prev : [...prev, v]));
    if (brandInputRef.current) brandInputRef.current.value = "";
  };

  // Eliminar marca de la lista
  const removeBrand = (b) => setBrands((prev) => prev.filter((x) => x !== b));

  // ====================== Interfaz de usuario ======================
  return (
    <div className="app-container">
      {/* Cabecera */}
      <header className="app-header">
        <h1 className="app-title">⛽ Gasolineras España</h1>
        <p className="app-subtitle">
          Encuentra las mejores gasolineras cerca de ti · Datos en tiempo real
        </p>
      </header>

      {/* Contenido principal */}
      <main className="app-main">
        {/* Panel izquierdo: Controles */}
        <aside className="controls-panel">
          {/* Ubicación */}
          <Section title="📍 Tu ubicación">
            <div className="input-group">
              <div className="input-field">
                <label className="input-label">Latitud</label>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value))}
                  className="input"
                />
              </div>
              <div className="input-field">
                <label className="input-label">Longitud</label>
                <input
                  type="number"
                  step="any"
                  value={lon}
                  onChange={(e) => setLon(parseFloat(e.target.value))}
                  className="input"
                />
              </div>
            </div>
            <button onClick={detectMyLocation} className="btn btn-primary btn-full mt-1">
              🎯 Usar mi ubicación
            </button>
          </Section>

          {/* Combustible y radio */}
          <Section title="⛽ Combustible y radio">
            <div className="input-field">
              <label className="input-label">Tipo de combustible</label>
              <select
                id="tipo-combustible"
                value={fuelKey}
                onChange={(e) => setFuelKey(e.target.value)}
                className="input"
              >
                {FUEL_FIELDS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-field">
              <label className="input-label">Radio de búsqueda (km)</label>
              <input
                type="number"
                min={1}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Math.max(1, parseInt(e.target.value || "0", 10)))}
                className="input"
              />
            </div>
          </Section>

          {/* Filtro por marcas */}
          <Section title="🏷️ Filtrar por marcas">
            <div className="brand-selector">
              <select ref={brandInputRef} id="brand-selector" className="input">
                <option value="">— Seleccionar marca —</option>
                {brandUniverse.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <button onClick={addBrand} className="btn btn-secondary">
                Añadir
              </button>
            </div>
            <div className="mode-buttons">
              <button
                onClick={() => setMode("whitelist")}
                className={mode === "whitelist" ? "mode-btn mode-btn-active" : "mode-btn"}
              >
                ✅ Incluir solo estas
              </button>
              <button
                onClick={() => setMode("blacklist")}
                className={mode === "blacklist" ? "mode-btn mode-btn-active" : "mode-btn"}
              >
                ❌ Excluir estas
              </button>
            </div>
            <div className="brand-chips">
              {brands.map((b) => (
                <button key={b} onClick={() => removeBrand(b)} className="chip-button mt-1">
                  <Chip>
                    {b} <span className="remove-icon">×</span>
                  </Chip>
                </button>
              ))}
            </div>
          </Section>

          {/* Orden y paginación */}
          <Section title="🔄 Orden y navegación">
            <div className="input-field">
              <label className="input-label">Ordenar por</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input"
              >
                <option value="price">💰 Precio</option>
                <option value="distance">📍 Distancia</option>
                <option value="brand">🏷️ Marca</option>
              </select>
            </div>
            <div className="pagination mt-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn btn-secondary prev"
                disabled={page === 1}
              >
                ← Anterior
              </button>
              <span className="page-info">
                Página {page} de {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn btn-secondary next"
                disabled={page === totalPages}
              >
                Siguiente →
              </button>
            </div>
          </Section>
        </aside>

        {/* Panel derecho: Resultados */}
        <section className="results-panel">
          {/* Resumen */}
          <Section
            title="📊 Resumen"
            right={
              loading ? (
                <span className="status-loading">⏳ Cargando...</span>
              ) : error ? (
                <span className="status-error">{error}</span>
              ) : (
                <span className="status-success">✅ {all.length} estaciones</span>
              )
            }
          >
            <div className="summary-cards">
              <div className="summary-card">
                <div className="summary-label">🎯 Más cercana</div>
                {nearest ? (
                  <ResultCard item={nearest} fuelKey={fuelKey} />
                ) : (
                  <div className="no-data">Sin datos</div>
                )}
              </div>
              <div className="summary-card">
                <div className="summary-label">💰 Más barata ({radiusKm} km)</div>
                {cheapestInRadius ? (
                  <ResultCard item={cheapestInRadius} fuelKey={fuelKey} />
                ) : (
                  <div className="no-data">No hay precios válidos en el radio</div>
                )}
              </div>
            </div>
          </Section>

          {/* Lista de resultados */}
          <Section title={`🗺️ Estaciones en ${radiusKm} km (${sorted.length})`}>
            {pageItems.length === 0 ? (
              <div className="no-data">Ajusta tus filtros para ver resultados</div>
            ) : (
              <ul className="results-list">
                {pageItems.map((it) => (
                  <li key={it.id}>
                    <ResultCard item={it} fuelKey={fuelKey} compact />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </section>
      </main>

      {/* Pie de página */}
      <footer className="app-footer">
        <p>
          💡 El estado "abierto" se calcula automáticamente. Para confirmación, consulta Google Maps.
        </p>
        <p>
          📊 Datos proporcionados por el Ministerio para la Transformación Digital y Función Pública
        </p>
      </footer>
    </div>
  );
}
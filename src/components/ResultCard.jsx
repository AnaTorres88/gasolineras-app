import React from "react";
import Chip from "./Chip";
import "./ResultCard.css";

/**
 * Catálogo de campos de combustible para mostrar en la UI
 */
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

/**
 * Determina si una estación está abierta ahora, leyendo el texto del "Horario".
 * 
 * @param {string} horario - Texto del horario de la estación
 * @returns {boolean|null} true (abierto), false (cerrado), null (desconocido)
 */
function isOpenNow(horario) {
  if (!horario) return null;
  const horarioStringFormateado = (horario + "").toUpperCase();
  if (horarioStringFormateado.includes("24H") || horarioStringFormateado.includes("24 H")) return true;

  try {
    const now = new Date();
    const day = now.getDay();
    const timeStr = now.toTimeString().slice(0, 5);

    const blocks = horarioStringFormateado.split(/;|\n|\|/).map((block) => block.trim());
    const dayMap = { L: 1, M: 2, X: 3, J: 4, V: 5, S: 6, D: 0 };

    for (const block of blocks) {
      const match = block.match(/([LMXJVSD])(?:-([LMXJVSD]))?\s*:\s*(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
      if (!match) continue;
      const [, d1, d2, from, to] = match;
      const startDay = dayMap[d1];
      const endDay = d2 ? dayMap[d2] : startDay;
      const inDayRange = startDay <= endDay
        ? day >= startDay && day <= endDay
        : day >= startDay || day <= endDay;
      if (!inDayRange) continue;
      if (from <= timeStr && timeStr <= to) return true;
    }
  } catch (_) {
    // Si algo falla al parsear, no hacemos nada
  }
  return false;
}

/**
 * Tarjeta de estación de servicio con información detallada
 * 
 * @param {object} props - Propiedades del componente
 * @param {object} props.item - Datos de la estación
 * @param {string} props.fuelKey - Clave del tipo de combustible seleccionado
 * @param {boolean} props.compact - Si true, muestra versión compacta sin horario
 * @returns {JSX.Element} Componente ResultCard
 */
export default function ResultCard({ item, fuelKey, compact = false }) {
  // Obtenemos el precio como texto tal cual viene en el JSON
  const priceStr = item.raw?.[fuelKey] || "—";
  
  // Calculamos el estado abierto/cerrado/indeterminado
  const open = isOpenNow(item.horario);
  
  // Etiqueta de estado legible para el usuario
  const statusLabel = open === null ? "?" : open ? "ABIERTO" : "CERRADO";
  
  // Clase CSS según el estado
  const statusClass = open === null 
    ? "status-unknown" 
    : open 
    ? "status-open" 
    : "status-closed";

  return (
    <div className="result-card">
      {/* Columna izquierda: información */}
      <div className="card-info">
        <div className="card-header">
          <h3 className="brand-name">
            {item.brand || "(Sin marca)"}
          </h3>
          {/* Badge de estado */}
          <span className={`status-badge ${statusClass}`}>
            {statusLabel}
          </span>
        </div>
        
        {/* Dirección */}
        <div className="card-address">
          {item.address} · {item.municipio} ({item.provincia})
        </div>
        
        {/* Horario (solo en vista no compacta) */}
        {!compact && (
          <div className="card-schedule">
            📅 Horario: {item.horario || "No disponible"}
          </div>
        )}
        
        {/* Chips informativos */}
        <div className="card-chips">
          <Chip>📍 {item.distanceKm.toFixed(2)} km</Chip>
          <Chip>⛽ {FUEL_FIELDS.find((f) => f.key === fuelKey)?.label}</Chip>
        </div>
      </div>

      {/* Columna derecha: precio y acciones */}
      <div className="card-actions">
        {/* Precio */}
        <div className="price-container">
          <div className="price-label">Precio</div>
          <div className="price-value">{priceStr} €</div>
        </div>
        
        {/* Botones de Google Maps */}
        <div className="map-buttons">
          <button
            href={`https://www.google.com/maps?q=${item.lat},${item.lon}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            🗺️ Ver mapa
          </button>
          <button
            href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lon}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            🚗 Cómo llegar
          </button>
        </div>
      </div>
    </div>
  );
}
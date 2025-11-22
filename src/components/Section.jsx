
import React from "react";
import "./Section.css";

/**
 * Section: contenedor visual (tarjeta) con título y contenido.
 * 
 * @param {object} props - Propiedades del componente
 * @param {string} props.title - Título de la sección
 * @param {React.ReactNode} props.right - Contenido opcional a la derecha del título (estatus, contadores, etc.)
 * @param {React.ReactNode} props.children - Contenido principal de la sección
 * @returns {JSX.Element} Componente Section
 */
export default function Section({ title, right, children }) {
  return (
    <section className="section-card">
      {/* Cabecera de la sección */}
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        {right && <div className="section-info">{right}</div>}
      </div>
      {/* Contenido de la sección */}
      <div className="section-content">
        {children}
      </div>
    </section>
  );
}
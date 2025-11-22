import React from "react";
import "./Chip.css";
/**
 * Chip simple para mostrar pequeñas etiquetas (distancia, combustible, etc.).
 * 
 * @param {object} props - Propiedades del componente
 * @param {React.ReactNode} props.children - Contenido del chip
 * @returns {JSX.Element} Componente Chip
 */
export default function Chip({ children }) {
  return (
    <span className="chip">
      {children}
    </span>
  );
}
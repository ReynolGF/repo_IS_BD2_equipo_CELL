interface PrintHeaderProps {
  title: string;
  subtitle?: string;
  filters?: string[];
}

/**
 * Cabecera visible únicamente al imprimir/exportar. Conserva contexto, filtros
 * y fecha de generación para que el PDF sea interpretable fuera de la app.
 */
export function PrintHeader({
  title,
  subtitle,
  filters = [],
}: PrintHeaderProps) {
  return (
    <div className="print-only" style={{ marginBottom: 18 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderBottom: "2px solid #1b2a4a",
          paddingBottom: 10,
          marginBottom: 8,
        }}
      >
        <div>
          <strong style={{ fontSize: 16, letterSpacing: 1 }}>MantenIA</strong>
          <div style={{ fontSize: 10, color: "#4b5b72" }}>
            Gestión de planes de mantenimiento industrial · Planta Sur
          </div>
        </div>
        <div style={{ fontSize: 9, textAlign: "right", color: "#4b5b72" }}>
          <div>Documento generado</div>
          <div>
            {new Intl.DateTimeFormat("es-CO", {
              dateStyle: "long",
              timeStyle: "short",
            }).format(new Date())}
          </div>
        </div>
      </div>
      <h1 style={{ fontSize: 18, margin: "8px 0 2px" }}>{title}</h1>
      {subtitle ? (
        <p style={{ fontSize: 10, color: "#4b5b72" }}>{subtitle}</p>
      ) : null}
      {filters.length > 0 ? (
        <p style={{ fontSize: 9, color: "#4b5b72", marginTop: 4 }}>
          Filtros: {filters.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

export function PrintFooter() {
  return (
    <div
      className="print-only"
      style={{
        marginTop: 16,
        paddingTop: 8,
        borderTop: "1px solid #cfd7e6",
        fontSize: 8,
        color: "#6b788c",
      }}
    >
      Información demostrativa. Los cálculos y campos pendientes de definición
      deben validarse con el contrato de backend antes de usarse como cifras
      oficiales.
    </div>
  );
}

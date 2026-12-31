const rubros = [
  { icon: "🏠", name: "Real Estate", count: "33+ inmobiliarias" },
  { icon: "🛒", name: "E-commerce", count: "5 negocios" },
  { icon: "📅", name: "Sistema de Reservas", count: "3 negocios y 4 empresas" },
  { icon: "🦷", name: "Clínica Dental", count: "3 consultorios" },
  { icon: "🍔", name: "Hamburguesería", count: "3 negocios" },
  { icon: "☀️", name: "Energía Solar", count: "1 empresa" },
];

export default function RubrosSection() {
  return (
    <section style={{ backgroundColor: "#050505", paddingTop: "100px", paddingBottom: "100px" }}>
      <style>{`
        .rubros-card { background:#0D0D0D; border:1px solid rgba(255,255,255,0.06); border-radius:20px; padding:32px 24px; text-align:center; transition:border-color .3s ease, transform .3s ease, box-shadow .3s ease; }
        .rubros-card:hover { border-color: rgba(255,20,20,0.25); box-shadow:0 0 60px rgba(255,20,20,0.06); transform: translateY(-4px); }
        @media (max-width: 1024px) { .rubros-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
        @media (max-width: 767px) {
          .rubros-container { padding-left: 24px !important; padding-right: 24px !important; }
          .rubros-heading { font-size: 32px !important; }
          .rubros-card { padding: 24px 8px !important; min-width: 0; }
          .rubros-grid { gap: 12px !important; grid-auto-rows: 1fr; }
          .rubros-card h3 { font-size: clamp(12.5px, 3.9vw, 16px) !important; overflow-wrap: anywhere; }
        }
      `}</style>
      <div className="rubros-container" style={{ maxWidth: "1280px", margin: "0 auto", paddingLeft: "80px", paddingRight: "80px" }}>
        <div style={{ textAlign: "center", marginBottom: "56px" }}>
          <p style={{ fontSize: "12px", fontWeight: 700, color: "#FF1414", letterSpacing: "3px", textTransform: "uppercase", marginBottom: "16px" }}>
            RUBROS
          </p>
          <h2 className="rubros-heading" style={{ fontSize: "44px", fontWeight: 800, color: "#ECECEC", lineHeight: 1.1, margin: "0 0 16px" }}>
            Rubros que ya <span style={{ color: "#FF1414" }}>confían en ICM-IA</span>
          </h2>
          <p style={{ fontSize: "18px", color: "#6B7280", maxWidth: "680px", margin: "16px auto 0", lineHeight: 1.6 }}>
            Nuestro sistema de inteligencia artificial ya está automatizando operaciones en múltiples industrias. Desde Real Estate hasta Clínicas Dentales.
          </p>
        </div>
        <div className="rubros-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px" }}>
          {rubros.map((r) => (
            <div key={r.name} className="rubros-card">
              <div style={{ fontSize: "40px", marginBottom: "16px" }}>{r.icon}</div>
              <h3 style={{ fontSize: "20px", fontWeight: 700, color: "#ECECEC", margin: "0 0 8px" }}>{r.name}</h3>
              <p style={{ fontSize: "15px", color: "#FF1414", fontWeight: 600, margin: 0 }}>{r.count}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

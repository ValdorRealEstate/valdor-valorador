import React from "react";

// El dibujo de la casa: primero el alzado (qué es y dónde está) y luego el plano, que cambia con cada respuesta.
// Lo recién añadido entra en naranja y se queda en blanco. Las medidas son orientativas, no un plano real.

const L = 640, A = 520;

function Trazo({ d, retraso = 0, clase = "" }: { d: string, retraso?: number, clase?: string }) {
  return <path d={d} pathLength={1} className={"trazo " + clase} style={{ animationDelay: `${retraso}s` }} />;
}
const caja = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;

// ---------- Alzado ----------
function Bloque({ tipo }: { tipo: string }) {
  const x = 210, w = 220, suelo = 420, h = 62, plantas = 4;
  const marcadas: { [k: string]: string[] } = {
    "Piso": ["2-0", "2-1", "2-2"], "Estudio": ["1-2"], "Dúplex": ["2-0", "2-1", "2-2", "3-0", "3-1", "3-2"],
    "Ático": ["4-0", "4-1"], "Local comercial": ["0-0"],
  };
  const m = marcadas[tipo] || [];
  const alto = suelo - h * plantas;
  const ventana = (id: string, vx: number, vy: number, vw: number, vh: number, i: number) => (
    <g key={id}>
      <rect x={vx} y={vy} width={vw} height={vh} className={"ventana" + (m.includes(id) ? " encendida" : "")} />
      <Trazo d={caja(vx, vy, vw, vh) + `M${vx + vw / 2} ${vy}v${vh}`} retraso={0.4 + i * 0.05} clase="fino" />
    </g>
  );
  return (
    <g>
      <Trazo d={`M${x} ${suelo}V${alto}h${w}V${suelo}`} />
      {[1, 2, 3].map(p => <Trazo key={p} d={`M${x} ${suelo - h * p}h${w}`} retraso={0.15 + p * 0.08} clase="fino" />)}
      {[1, 2, 3].map(p => [0, 1, 2].map(c => ventana(`${p}-${c}`, x + 24 + c * 66, suelo - h * p - 46, 40, 32, p * 3 + c)))}
      {ventana("0-0", x + 24, suelo - 44, 106, 44, 1)}
      <Trazo d={caja(x + 156, suelo - 46, 40, 46)} retraso={0.5} clase="fino" />
      <Trazo d={`M${x + 30} ${alto}v-50h${w - 60}v50`} retraso={0.35} />
      {ventana("4-0", x + 52, alto - 38, 48, 38, 12)}
      {ventana("4-1", x + 120, alto - 38, 48, 38, 13)}
    </g>
  );
}

function Casa() {
  return (
    <g>
      <Trazo d="M190 420V270L320 180L450 270V420" />
      <Trazo d="M168 285L320 180L472 285" retraso={0.2} />
      <Trazo d="M395 232V190h26v60" retraso={0.4} clase="fino" />
      {[[222, 300], [362, 300], [362, 365]].map(([vx, vy], i) => (
        <g key={i}>
          <rect x={vx} y={vy} width={56} height={38} className="ventana encendida" />
          <Trazo d={caja(vx, vy, 56, 38) + `M${vx + 28} ${vy}v38`} retraso={0.5 + i * 0.1} clase="fino" />
        </g>
      ))}
      <Trazo d={caja(228, 358, 44, 62)} retraso={0.6} clase="fino" />
    </g>
  );
}

function Solar() {
  return (
    <g>
      <path d="M150 400L300 290L510 330L380 450Z" className="ventana encendida" />
      <Trazo d="M150 400L300 290L510 330L380 450Z" />
      <Trazo d="M150 400v-34M300 290v-34M510 330v-34M380 450v-34" retraso={0.5} />
      <Trazo d="M150 372L300 262L510 302L380 422Z" retraso={0.7} clase="fino" />
    </g>
  );
}

// El árbol del logo, a línea
const arbol = (x: number, y: number, s = 1) =>
  `M${x} ${y}v${-58 * s}` + [0, 1, 2, 3].map(i =>
    `M${x - (18 - i * 4) * s} ${y - (8 + i * 11) * s}L${x} ${y - (22 + i * 11) * s}L${x + (18 - i * 4) * s} ${y - (8 + i * 11) * s}`).join("");

function Alzado({ form }: { form: any }) {
  const solar = form.tipo === "Solar / Terreno", casa = form.tipo === "Casa / Chalet";
  const rotulo = [form.calle, form.municipio].filter(Boolean).join(" · ");
  const corto = rotulo.length > 40 ? rotulo.slice(0, 39) + "…" : rotulo;
  return (
    <g>
      {!solar && <Trazo d="M70 420H570" clase="fino" />}
      <g key={casa ? "casa" : solar ? "solar" : "bloque"}>
        {casa ? <Casa /> : solar ? <Solar /> : <Bloque tipo={form.tipo} />}
      </g>
      {!solar && <>
        <Trazo d={arbol(120, 420, 1.15)} retraso={0.7} clase="fino" />
        <Trazo d={arbol(520, 420, 0.9)} retraso={0.85} clase="fino" />
      </>}
      <text x={L / 2} y={490} className="rotulo" textAnchor="middle">{corto}</text>
    </g>
  );
}

// ---------- Plano ----------
function Sala({ x, y, w, h, nombre, puerta }: any) {
  const geo: any = { x: `${x}px`, y: `${y}px`, width: `${w}px`, height: `${h}px` };
  const r = Math.min(24, w * 0.4, h * 0.4), abajo = puerta === "abajo";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} style={geo} pathLength={1} className="sala" />
      <g className="mueve" style={{ transform: `translate(${x + w / 2}px, ${abajo ? y + h : y}px)` }}>
        <path className="trazo fino" pathLength={1} style={{ animationDelay: "0.4s" }}
          d={abajo ? `M${-r / 2} 0v${-r}A${r} ${r} 0 0 1 ${r / 2} 0` : `M${-r / 2} 0v${r}A${r} ${r} 0 0 0 ${r / 2} 0`} />
      </g>
      {w > 50 && (
        <g className="mueve" style={{ transform: `translate(${x + w / 2}px, ${y + h / 2 + (abajo ? -10 : 18)}px)` }}>
          <text textAnchor="middle" className={"nota aparece" + (w < 84 ? " estrecha" : "")}>{nombre}</text>
        </g>
      )}
    </g>
  );
}

function Plano({ form }: { form: any }) {
  const solar = form.tipo === "Solar / Terreno", local = form.tipo === "Local comercial";
  const e = solar ? 1 : Math.max(0.66, Math.min(1.12, Math.sqrt(form.metros / 95)));
  const w = Math.round(350 * e), h = Math.round(232 * e);
  const x = Math.round((L - w) / 2), y = Math.round(246 - h / 2);
  const ex: string[] = solar ? [] : form.extras || [];
  const hab = solar || local ? 0 : Math.min(6, form.habitaciones), ban = solar ? 0 : Math.min(3, form.banos);
  const dia = hab + ban > 0 ? Math.round(w * (hab > 2 ? 0.4 : 0.52)) : w; // zona de día: salón y cocina
  const nx = x + dia, nw = w - dia, pasillo = Math.round(h * 0.13);

  const arriba = Math.ceil(hab / 2), listaA: string[] = [], listaB: string[] = [];
  for (let i = 0; i < hab; i++) (i < arriba ? listaA : listaB).push(`Hab. ${i + 1}`);
  const enA = hab === 0;
  for (let i = 0; i < ban; i++) (enA ? listaA : listaB).push(ban > 1 ? `Baño ${i + 1}` : "Baño");
  const alto = listaB.length ? (h - pasillo) / 2 : h - pasillo;
  const fila = (l: string[], fy: number, puerta: string) => l.map((n, i) => (
    <Sala key={n === "Baño" ? "Baño 1" : n} nombre={n} x={nx + (nw / l.length) * i} y={fy} w={nw / l.length} h={alto} puerta={puerta} />
  ));

  const estado = ({ "A reformar": "reformar", "Reformado": "reformado", "Obra nueva o seminuevo": "nuevo" } as any)[form.estado] || "";
  const geo: any = { x: `${x}px`, y: `${y}px`, width: `${w}px`, height: `${h}px` };
  const pon = (n: string, tx: number, ty: number, hijo: any) => ex.includes(n) &&
    <g key={n} className="mueve" style={{ transform: `translate(${tx}px, ${ty}px)` }}>{hijo}</g>;
  const lamas = Array.from({ length: Math.floor((dia - 4) / 16) }, (_, i) => `M${(i + 1) * 16} 0v42`).join("");

  return (
    <g className={"plano " + estado}>
      <rect style={geo} x={x} y={y} width={w} height={h} className="suelo" />
      <rect style={geo} x={x} y={y} width={w} height={h} pathLength={1} className="sala muro" />
      {fila(listaA, y, "abajo")}
      {fila(listaB, y + h - alto, "arriba")}

      <g className="mueve" style={{ transform: `translate(${x + dia / 2}px, ${y + h / 2}px)` }}>
        <text textAnchor="middle" className="metros" y={14}>{form.metros}</text>
        <text textAnchor="middle" className="nota" y={38}>m²</text>
      </g>

      {/* Cotas */}
      <g className="mueve" style={{ transform: `translate(${x}px, ${y - 24}px)` }}>
        <path d={`M0 0H${w}M0 -6V6M${w} -6V6`} className="cota" />
      </g>
      <g className="mueve" style={{ transform: `translate(${x - 24}px, ${y}px)` }}>
        <path d={`M0 0V${h}M-6 0H6M-6 ${h}H6`} className="cota" />
      </g>

      {pon("Terraza", x, y + h, <>
        <Trazo d={caja(0, 0, dia, 42)} /><Trazo d={lamas} retraso={0.3} clase="fino" />
      </>)}
      {pon("Parking", x + w + 18, y + h - 104, <>
        <Trazo d={caja(0, 0, 56, 104)} />
        <Trazo d="M14 22q14 -12 28 0v60q-14 8 -28 0zM14 38h28M14 68h28" retraso={0.3} clase="fino" />
      </>)}
      {pon("Trastero", x + w + 18, y, <>
        <Trazo d={caja(0, 0, 40, 40)} /><Trazo d="M0 13h40M0 26h40" retraso={0.3} clase="fino" />
      </>)}
      {pon("Jardín", x - 58, y + h, <>
        <Trazo d={arbol(0, 0, 1)} /><Trazo d={arbol(-36, 0, 0.75)} retraso={0.2} /><Trazo d={arbol(-2, -78, 0.7)} retraso={0.35} />
      </>)}
      {pon("Piscina", x + dia + 14, y + h + 16, <>
        <Trazo d={caja(0, 0, Math.max(90, nw - 14), 44)} />
        <Trazo d="M12 16q8 -7 16 0t16 0t16 0M24 31q8 -7 16 0t16 0" retraso={0.3} clase="fino" />
      </>)}
      {pon("Ascensor", x + dia - 38, y, <>
        <Trazo d={caja(0, 0, 38, 38)} /><Trazo d="M0 0l38 38M38 0l-38 38" retraso={0.3} clase="fino" />
      </>)}
      {pon("Vistas", x + dia / 2 - 14, y, <>
        <Trazo d="M0 0L-52 -88M0 0L52 -88" clase="fino" /><Trazo d="M-52 -88Q0 -112 52 -88" retraso={0.3} />
      </>)}
      {pon("Aire acondicionado", x + 12, y + 14, <>
        <Trazo d={caja(0, 0, 44, 14)} /><Trazo d="M10 21v7M22 21v11M34 21v7" retraso={0.3} clase="fino" />
      </>)}
    </g>
  );
}

export default function Dibujo({ form, plano }: { form: any, plano: boolean }) {
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="dibujo" role="img" aria-label="Dibujo de tu vivienda según tus respuestas">
      {plano
        ? <g key="plano" className="entra"><Plano form={form} /></g>
        : <g key="alzado" className="entra"><Alzado form={form} /></g>}
    </svg>
  );
}

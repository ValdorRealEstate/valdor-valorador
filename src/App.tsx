import React, { useEffect, useRef, useState } from "react";
import Dibujo from "./Dibujo";
import "./styles.css";

// Valorador web · solo recoge datos, sin dar ningún precio (Dani, 23/12/2026), hasta conectar datos de mercado fiables.
// El lead va al mismo webhook de Make de siempre → RPC valorador_web_lead del CRM.

const MAKE_WEBHOOK = "https://hook.eu1.make.com/98fql1pvcfa0n5oiqnbqwcvwp2umw4co";
const WA_VALIA = "34936419392";
const PRIVACIDAD = "https://www.valdorrealestate.com/ppt/";
// En las vistas previas (rama de Vercel, local) no se envía nada.
const PREVIA = /^valdor-valorador-.+\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(window.location.hostname);

const SOLAR = "Solar / Terreno", LOCAL = "Local comercial", OTRO = "Otro municipio";
const TIPOS = ["Piso", "Casa / Chalet", "Ático", "Dúplex", "Estudio", LOCAL, SOLAR];
const MUNICIPIOS = ["Terrassa", "Sabadell", "Sant Quirze del Vallès", "Ripollet", "Castellar del Vallès", "Rubí"];
const EXTRAS = ["Terraza", "Parking", "Trastero", "Ascensor", "Jardín", "Piscina", "Vistas", "Aire acondicionado"];
const ESTADOS = ["A reformar", "Buen estado", "Reformado", "Obra nueva o seminuevo"];
const PLANTAS = ["Bajo", "Entreplanta", "1ª a 3ª", "4ª a 6ª", "7ª o más", "Última"];
const PLAZOS = ["Cuanto antes", "En unos meses", "Más adelante", "Solo quiero saber cuánto vale"];

const VACIO = {
  tipo: "", municipio: "", otro: false, calle: "", metros: 80, habitaciones: 3, banos: 1, extras: [] as string[],
  estado: "", planta: "", plazo: "", nombre: "", telefono: "", email: "", acepta: false, web: "",
};
type Form = typeof VACIO;

const pasosDe = (f: Form) => f.tipo === SOLAR
  ? ["tipo", "donde", "metros", "plazo", "contacto"]
  : ["tipo", "donde", "metros", "extras", "estado", "plazo", "contacto"];
const sinPlanta = (f: Form) => ["Casa / Chalet", LOCAL, SOLAR].includes(f.tipo);

const telOk = (t: string) => t.replace(/\D/g, "").length >= 9;
const mailOk = (m: string) => !m.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.trim());

function completo(paso: string, f: Form) {
  if (paso === "tipo") return !!f.tipo;
  if (paso === "donde") return f.municipio.trim().length > 1 && f.calle.trim().length > 3;
  if (paso === "metros") return f.metros >= 15;
  if (paso === "estado") return !!f.estado;
  if (paso === "plazo") return !!f.plazo;
  if (paso === "contacto") return f.nombre.trim().length > 1 && telOk(f.telefono) && mailOk(f.email) && f.acepta;
  return true;
}

function datosLead(f: Form) {
  const solar = f.tipo === SOLAR, sinHab = solar || f.tipo === LOCAL;
  return {
    nombre: f.nombre.trim(), telefono: f.telefono.trim(), email: f.email.trim(),
    direccion: `${f.calle.trim()}, ${f.municipio.trim()}`, zona: f.municipio.trim(),
    tipo_inmueble: f.tipo, metros: f.metros,
    habitaciones: sinHab ? "" : f.habitaciones, banos: solar ? "" : f.banos,
    extras: [...(solar ? [] : f.extras), `Vender: ${f.plazo.toLowerCase()}`].join(", "),
    estado: solar ? "" : f.estado, planta: sinPlanta(f) ? "" : f.planta,
    precio_minimo: "", precio_estimado: "", precio_optimo: "", precio_m2: "",
    fecha: new Date().toISOString(), fuente: "Valorador Valdor Web",
  };
}

async function enviar(f: Form) {
  if (f.web) return; // casilla trampa: solo la rellenan los robots
  if (PREVIA) { await new Promise(r => setTimeout(r, 900)); return; }
  const r = await fetch(MAKE_WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datosLead(f)) });
  if (!r.ok) throw new Error("envío " + r.status);
}

function Opciones({ lista, valor, elegir, varias = false, nombre }: { lista: string[], valor: any, elegir: (v: any) => void, varias?: boolean, nombre: string }) {
  return (
    <div className="opciones" role="group" aria-label={nombre}>
      {lista.map((o, i) => {
        const si = varias ? valor.includes(o) : valor === o;
        return (
          <button key={o} type="button" aria-pressed={si} className="opcion" style={{ animationDelay: `${0.08 + i * 0.035}s` }}
            onClick={() => elegir(varias ? (si ? valor.filter((x: string) => x !== o) : [...valor, o]) : o)}>{o}</button>
        );
      })}
    </div>
  );
}

function Contador({ nombre, valor, cambiar, min, max }: { nombre: string, valor: number, cambiar: (n: number) => void, min: number, max: number }) {
  return (
    <div className="contador" role="group" aria-label={nombre}>
      <span className="contador-nombre">{nombre}</span>
      <button type="button" aria-label={`Quitar: ${nombre}`} disabled={valor <= min} onClick={() => cambiar(valor - 1)}>−</button>
      <output key={valor} aria-live="polite">{valor}</output>
      <button type="button" aria-label={`Añadir: ${nombre}`} disabled={valor >= max} onClick={() => cambiar(valor + 1)}>+</button>
    </div>
  );
}

const TITULOS: { [k: string]: [string, string] } = {
  tipo: ["¿Qué quieres valorar?", "Ve respondiendo y dibujamos tu vivienda contigo."],
  donde: ["¿Dónde está?", "La calle importa tanto como los metros."],
  metros: ["¿Qué tamaño tiene?", "En metros construidos. Si no los sabes, a ojo."],
  extras: ["¿Qué más tiene?", "Marca todo lo que haya. Si no tiene nada de esto, sigue."],
  estado: ["¿Cómo está por dentro?", "Sin maquillarlo: nos ayuda a valorarla bien."],
  plazo: ["¿Cuándo te gustaría vender?", "Nos sirve para saber cómo ayudarte."],
  contacto: ["¿Con quién hablamos?", "Estudiamos tu vivienda y te contactamos para darte la valoración. Gratis y sin compromiso."],
};

function Cajetin({ f }: { f: Form }) {
  const filas = [
    ["Inmueble", f.tipo],
    ["Situación", [f.calle, f.municipio].filter(Boolean).join(", ")],
    ["Estado", f.estado],
  ];
  return (
    <dl className="cajetin">
      {filas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || "Por saber"}</dd></div>)}
    </dl>
  );
}

export default function Valorador() {
  const [f, setF] = useState<Form>(VACIO);
  const [i, setI] = useState(0);
  const [atras, setAtras] = useState(false);
  const [fase, setFase] = useState<"form" | "enviando" | "error" | "hecho">("form");
  const titulo = useRef<HTMLHeadingElement>(null);
  const movido = useRef(false);

  const pasos = pasosDe(f), paso = pasos[i];
  const pon = (c: Partial<Form>) => setF(a => ({ ...a, ...c }));
  const listo = completo(paso, f);
  const hecho = fase === "hecho";

  useEffect(() => {
    if (movido.current) titulo.current?.focus({ preventScroll: true });
  }, [i, hecho]);

  const ir = (n: number) => { movido.current = true; setAtras(n < i); setI(n); setFase("form"); };

  const seguir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listo || fase === "enviando") return;
    if (paso !== "contacto") { ir(i + 1); return; }
    setFase("enviando");
    try {
      await enviar(f);
      setFase("hecho");
      if (!PREVIA && !f.web && (window as any).fbq) (window as any).fbq("track", "Lead");
    } catch (err) { setFase("error"); }
  };

  const resumen = `Hola, quiero valorar mi vivienda: ${f.tipo}, ${f.metros} m², en ${f.calle}, ${f.municipio}.`;
  const wa = `https://wa.me/${WA_VALIA}?text=${encodeURIComponent(resumen)}`;
  const [h, sub] = TITULOS[paso];

  return (
    <main className={"valorador" + (hecho ? " fin" : "")}>
      {PREVIA && <p className="previa">Vista previa: no se envía ningún dato</p>}
      <section className="lamina">
        <img src="/logo-valdor.png" alt="Valdor Real Estate" className="logo" />
        <Dibujo form={f} plano={i >= 2 || hecho} />
        <Cajetin f={f} />
      </section>

      <section className="hoja">
        {!hecho ? (
          <form onSubmit={seguir} noValidate>
            <div className="avance" role="progressbar" aria-label="Avance" aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={i + 1}>
              {pasos.map((p, n) => <span key={p} className={n <= i ? "si" : ""} />)}
            </div>
            <div key={paso} className={"paso" + (atras ? " atras" : "")}>
              <h1 ref={titulo} tabIndex={-1}>{h}</h1>
              <p className="sub">{sub}</p>

              {paso === "tipo" && <Opciones nombre="Tipo de inmueble" lista={TIPOS} valor={f.tipo} elegir={v => pon({ tipo: v })} />}

              {paso === "donde" && <>
                <Opciones nombre="Municipio" lista={[...MUNICIPIOS, OTRO]} valor={f.otro ? OTRO : f.municipio}
                  elegir={v => v === OTRO ? pon({ otro: true, municipio: "" }) : pon({ otro: false, municipio: v })} />
                {f.otro && <label className="campo">Municipio
                  <input type="text" autoComplete="address-level2" value={f.municipio} onChange={e => pon({ municipio: e.target.value })} /></label>}
                <label className="campo">Calle y número
                  <input type="text" autoComplete="street-address" value={f.calle} onChange={e => pon({ calle: e.target.value })} /></label>
              </>}

              {paso === "metros" && <>
                <div className="medida">
                  <input type="number" inputMode="numeric" aria-label="Metros construidos" value={f.metros || ""} style={{ width: `${Math.max(2, String(f.metros || "").length) + 0.3}ch` }}
                    onChange={e => pon({ metros: Math.min(99999, parseInt(e.target.value, 10) || 0) })} /><span>m²</span>
                </div>
                <input type="range" aria-label="Metros construidos" min={20} max={f.tipo === SOLAR ? 2000 : 350} step={f.tipo === SOLAR ? 20 : 5}
                  value={f.metros} onChange={e => pon({ metros: parseInt(e.target.value, 10) })} />
                {f.tipo !== SOLAR && f.tipo !== LOCAL && <Contador nombre="Habitaciones" valor={f.habitaciones} min={0} max={10} cambiar={n => pon({ habitaciones: n })} />}
                {f.tipo !== SOLAR && <Contador nombre="Baños" valor={f.banos} min={f.tipo === LOCAL ? 0 : 1} max={6} cambiar={n => pon({ banos: n })} />}
              </>}

              {paso === "extras" && <Opciones nombre="Extras" varias lista={EXTRAS} valor={f.extras} elegir={v => pon({ extras: v })} />}

              {paso === "estado" && <>
                <Opciones nombre="Estado" lista={ESTADOS} valor={f.estado} elegir={v => pon({ estado: v })} />
                {!sinPlanta(f) && <><h2>¿En qué planta?</h2>
                  <Opciones nombre="Planta" lista={PLANTAS} valor={f.planta} elegir={v => pon({ planta: v })} /></>}
              </>}

              {paso === "plazo" && <Opciones nombre="Plazo" lista={PLAZOS} valor={f.plazo} elegir={v => pon({ plazo: v })} />}

              {paso === "contacto" && <>
                <label className="campo">Nombre
                  <input type="text" autoComplete="name" value={f.nombre} onChange={e => pon({ nombre: e.target.value })} /></label>
                <label className="campo">Teléfono
                  <input type="tel" autoComplete="tel" value={f.telefono} onChange={e => pon({ telefono: e.target.value })} /></label>
                <label className="campo">Email (si quieres)
                  <input type="email" autoComplete="email" value={f.email} onChange={e => pon({ email: e.target.value })} /></label>
                <input className="trampa" type="text" name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.web} onChange={e => pon({ web: e.target.value })} />
                <label className="acepta">
                  <input type="checkbox" checked={f.acepta} onChange={e => pon({ acepta: e.target.checked })} />
                  <span>He leído la <a href={PRIVACIDAD} target="_blank" rel="noopener noreferrer">política de privacidad</a> y acepto que Valdor me contacte por esta valoración.</span>
                </label>
              </>}
            </div>

            {fase === "error" && <p className="error" role="alert">No hemos podido enviar tus datos. Prueba otra vez o <a href={wa} target="_blank" rel="noopener noreferrer">mándanoslos por WhatsApp</a>.</p>}
            <div className="mandos">
              {i > 0 && <button type="button" className="volver" onClick={() => ir(i - 1)}>Atrás</button>}
              <button type="submit" className="principal" disabled={!listo || fase === "enviando"}>
                {fase === "enviando" ? "Enviando…" : paso === "contacto" ? "Pedir mi valoración" : "Siguiente"}
              </button>
            </div>
          </form>
        ) : (
          <div className="paso gracias">
            <h1 ref={titulo} tabIndex={-1}>Vender es fácil.<br />Vender bien es <span className="oficio">un oficio.</span></h1>
            <p className="sub">Gracias, {f.nombre.trim().split(" ")[0]}. Ya tenemos los datos de tu vivienda.</p>
            <ol>
              <li>Estudiamos tu vivienda y lo que se mueve en tu zona.</li>
              <li>Te contactamos para darte la valoración y resolver tus dudas.</li>
              <li>Tú decides si quieres vender, cuándo y cómo.</li>
            </ol>
            <a className="principal" href={wa} target="_blank" rel="noopener noreferrer">Seguir por WhatsApp</a>
          </div>
        )}
      </section>
    </main>
  );
}

import React, { useState, useEffect, useRef, useMemo, useCallback, useContext } from 'react';
import { Car, Plus, Search, FileText, Download, Trash2, Edit2, X, Check, ChevronLeft, ChevronRight, ChevronDown, Calendar, Building2, Wrench, ClipboardList, PenLine, Eye, AlertCircle, CheckCircle2, Clock, Loader2, Cloud, CloudOff, FolderOpen, AlertTriangle, Lock, RotateCcw, Receipt, DollarSign, History, LogOut, Copy, KeyRound, EyeOff, MoreVertical, UserPlus, Info } from 'lucide-react';
import { supabase } from './supabase';

// ====== CATÁLOGOS ======

// Las EMPRESAS viven en la tabla `empresas` de Supabase (ver EmpresasProvider / useEmpresas)

const MARCAS_CATALOGO = {
  'CHANGAN': [],
  'CHEVROLET': ['COLORADO'],
  'FORD': ['MAVERICK', 'RANGER'],
  'GWM': ['POER'],
  'JAC': [],
  'MACK': [],
  'MAXUS': ['T-60', 'T-90'],
  'MAZDA': [],
  'MERCEDES BENZ': ['SPRINTER'],
  'MITSUBISHI': ['L200'],
  'NISSAN': ['NAVARA'],
  'TOYOTA': ['HILUX'],
  'VOLKSWAGEN': ['CONSTELLATION'],
  'VOLVO': []
};

const MARCAS_LISTA = Object.keys(MARCAS_CATALOGO);

// SERVICIOS — algunos requieren cantidad
const SERVICIOS_CATALOGO = [
  { nombre: 'Lavado Full (exterior, interior y chasis)', requiereCantidad: false },
  { nombre: 'Lavado Full Diurno (Comtecsa)', requiereCantidad: false },
  { nombre: 'Lavado Full Nocturno (Comtecsa)', requiereCantidad: false },
  { nombre: 'Lavado Exterior Completo (exterior y chasis)', requiereCantidad: false },
  { nombre: 'Limpieza Interior', requiereCantidad: false },
  { nombre: 'Lavado Exterior (sin chasis)', requiereCantidad: false },
  { nombre: 'Lavado de Tapiz', requiereCantidad: false },
  { nombre: 'Instalación de Fundas Asientos', requiereCantidad: false },
  { nombre: 'Recarga de Adblue', requiereCantidad: true, unidad: 'litros', campo: 'cantidad_adblue_litros', tipo: 'entero' },
  { nombre: 'Torqueo de Neumáticos', requiereCantidad: false },
  { nombre: 'Mantención Aire Acondicionado', requiereCantidad: false },
  { nombre: 'Cambio Filtro Aire', requiereCantidad: false },
  { nombre: 'Cambio Filtro Polen', requiereCantidad: false },
  { nombre: 'Lavado solo chasis', requiereCantidad: false }
];

// EQUIPAMIENTO — la mayoría requiere cantidad
const EQUIPAMIENTO_CATALOGO = [
  { nombre: 'Pertiga Normal', requiereCantidad: false },
  { nombre: 'Pertiga Full Led', requiereCantidad: false },
  { nombre: 'Cuñas', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_cunas', tipo: 'entero' },
  { nombre: 'Piola para cuñas', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_piola_cunas', tipo: 'entero' },
  { nombre: 'Porta cuñas', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_porta_cunas', tipo: 'entero' },
  { nombre: 'Checkpoint tipo gota', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_checkpoint', tipo: 'entero' },
  { nombre: 'Baliza', requiereCantidad: false },
  { nombre: 'Focos Mineros', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_focos_mineros', tipo: 'entero' },
  { nombre: 'Mallas elásticas', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_mallas_elasticas', tipo: 'entero' },
  { nombre: 'Cambio de Cinta Reflectante', requiereCantidad: true, unidad: 'metros', campo: 'cantidad_cinta_metros', tipo: 'decimal' },
  { nombre: 'Cambio de Foco Trasero', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_focos_traseros', tipo: 'entero' },
  { nombre: 'Cambio de Faroles Delanteros', requiereCantidad: true, unidad: 'unidades', campo: 'cantidad_faroles_delanteros', tipo: 'entero' }
];

const TIPOS_VEHICULO = ['Camioneta', 'Camión', 'Bus', 'Minibus', 'Automóvil', 'SUV', 'Furgón', 'Maquinaria'];

// Personal Luandi que recibe/entrega vehículos
const PERSONAL_LUANDI_CATALOGO = [
  'Catherine Traslaviña',
  'Francisco Santana',
  'Kevin Riveros',
  'Hugo Borjas',
  'Luis Vargas'
];

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function getPeriodoKey(fecha) {
  const d = new Date(fecha);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getPeriodoLabel(periodoKey) {
  const [year, month] = periodoKey.split('-');
  return `${MESES[parseInt(month) - 1]} ${year}`;
}

// ===== Patente =====
// Se ingresa y almacena SIN guion ni espacios (solo letras/números, máx 6).
// Se MUESTRA (app, PDF, Excel) con formato XXYY-12 (4 caracteres, guion, 2 caracteres).
function limpiarPatente(valor) {
  return (valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function formatPatente(valor) {
  const limpia = (valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (limpia.length === 6) return `${limpia.slice(0, 4)}-${limpia.slice(4)}`;
  return limpia;
}

function dbToApp(row) {
  return {
    id: row.id,
    n_control: row.n_control,
    nombre_empresa: row.nombre_empresa || '',
    patente: row.patente || '',
    tipo_vehiculo: row.tipo_vehiculo || '',
    marca: row.marca || '',
    modelo: row.modelo || '',
    kilometraje: row.kilometraje || '',
    servicios: row.servicios || [],
    servicios_otros: row.servicios_otros || '',
    equipamiento: row.equipamiento || [],
    equipamiento_otros: row.equipamiento_otros || '',
    // Cantidades
    cantidad_adblue_litros: row.cantidad_adblue_litros || '',
    cantidad_cunas: row.cantidad_cunas || '',
    cantidad_piola_cunas: row.cantidad_piola_cunas || '',
    cantidad_porta_cunas: row.cantidad_porta_cunas || '',
    cantidad_checkpoint: row.cantidad_checkpoint || '',
    cantidad_focos_mineros: row.cantidad_focos_mineros || '',
    cantidad_mallas_elasticas: row.cantidad_mallas_elasticas || '',
    cantidad_cinta_metros: row.cantidad_cinta_metros || '',
    cantidad_focos_traseros: row.cantidad_focos_traseros || '',
    cantidad_faroles_delanteros: row.cantidad_faroles_delanteros || '',
    cliente_entrega_fecha: row.cliente_entrega_fecha || '',
    cliente_entrega_hora: row.cliente_entrega_hora ? row.cliente_entrega_hora.slice(0, 5) : '',
    cliente_entrega_persona: row.cliente_entrega_persona || '',
    cliente_entrega_firma: 'cliente_entrega_firma' in row ? (row.cliente_entrega_firma || '') : undefined,
    cliente_entrega_sin_firma: row.cliente_entrega_sin_firma || false,
    cliente_entrega_motivo_sin_firma: row.cliente_entrega_motivo_sin_firma || '',
    luandi_recibe_fecha: row.luandi_recibe_fecha || '',
    luandi_recibe_hora: row.luandi_recibe_hora ? row.luandi_recibe_hora.slice(0, 5) : '',
    luandi_recibe_persona: row.luandi_recibe_persona || '',
    luandi_entrega_fecha: row.luandi_entrega_fecha || '',
    luandi_entrega_hora: row.luandi_entrega_hora ? row.luandi_entrega_hora.slice(0, 5) : '',
    luandi_entrega_persona: row.luandi_entrega_persona || '',
    cliente_recibe_fecha: row.cliente_recibe_fecha || '',
    cliente_recibe_hora: row.cliente_recibe_hora ? row.cliente_recibe_hora.slice(0, 5) : '',
    cliente_recibe_persona: row.cliente_recibe_persona || '',
    cliente_recibe_firma: 'cliente_recibe_firma' in row ? (row.cliente_recibe_firma || '') : undefined,
    firmas_cargadas: 'cliente_entrega_firma' in row,
    observaciones: row.observaciones || '',
    observaciones_entrega: row.observaciones_entrega || '',
    estado: row.estado || 'en_proceso',
    fecha_creacion: row.fecha_creacion
  };
}

function appToDb(data) {
  const clean = { ...data };
  // Campo interno de la app, no existe en la base de datos
  delete clean.firmas_cargadas;
  // SEGURIDAD: si una firma no fue cargada (undefined), NO se envía,
  // para no sobrescribir con vacío una firma ya registrada.
  if (clean.cliente_entrega_firma === undefined) delete clean.cliente_entrega_firma;
  if (clean.cliente_recibe_firma === undefined) delete clean.cliente_recibe_firma;
  const dateFields = ['cliente_entrega_fecha', 'luandi_recibe_fecha', 'luandi_entrega_fecha', 'cliente_recibe_fecha'];
  const timeFields = ['cliente_entrega_hora', 'luandi_recibe_hora', 'luandi_entrega_hora', 'cliente_recibe_hora'];
  [...dateFields, ...timeFields].forEach(f => {
    if (clean[f] === '') clean[f] = null;
  });
  // Todos los campos de cantidad
  const numFields = [
    'cantidad_adblue_litros',
    'cantidad_cunas',
    'cantidad_piola_cunas',
    'cantidad_porta_cunas',
    'cantidad_checkpoint',
    'cantidad_focos_mineros',
    'cantidad_mallas_elasticas',
    'cantidad_cinta_metros',
    'cantidad_focos_traseros',
    'cantidad_faroles_delanteros'
  ];
  numFields.forEach(f => {
    if (clean[f] === '' || clean[f] === undefined) clean[f] = null;
    else if (typeof clean[f] === 'string') clean[f] = Number(clean[f]);
  });
  return clean;
}

function SignaturePad({ value, onChange, label, readOnly = false }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(!!value);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 3.2;

    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = value;
      setHasSignature(true);
    }
  }, [value]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (e.touches && e.touches[0]) {
      return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDrawing = (e) => {
    if (readOnly) return;
    e.preventDefault();
    setIsDrawing(true);
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawing || readOnly) return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing || readOnly) return;
    setIsDrawing(false);
    setHasSignature(true);
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onChange(dataUrl);
  };

  const clear = () => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange('');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-medium text-slate-600 flex items-center gap-1">
          {label}
          {readOnly && <Lock size={11} className="text-slate-400" />}
        </label>
        {hasSignature && !readOnly && (
          <button type="button" onClick={clear} className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1">
            <Trash2 size={12} /> Limpiar
          </button>
        )}
      </div>
      <div className={`relative border-2 ${readOnly ? 'border-slate-200 bg-slate-50' : 'border-dashed border-slate-300 bg-white'} rounded-lg`}>
        <canvas
          ref={canvasRef}
          className={`w-full h-44 rounded-lg ${readOnly ? 'cursor-not-allowed' : 'touch-none cursor-crosshair'}`}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        {!hasSignature && !readOnly && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-sm">
            <PenLine size={16} className="mr-2" /> Firme aquí
          </div>
        )}
        {!hasSignature && readOnly && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-sm">
            Sin firma registrada
          </div>
        )}
      </div>
      {readOnly && (
        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
          <Lock size={11} /> Firma protegida. No se puede modificar después de registrada.
        </p>
      )}
    </div>
  );
}

function AlertModal({ title, message, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="text-amber-600" size={22} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
            <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{message}</p>
          </div>
        </div>
        <button onClick={onClose} className="w-full btn-primary justify-center">
          Entendido
        </button>
      </div>
    </div>
  );
}

function ConfirmModal({ title, message, confirmText, cancelText, confirmColor, onConfirm, onCancel }) {
  const colors = {
    red: 'bg-red-600 hover:bg-red-700',
    amber: 'bg-amber-600 hover:bg-amber-700',
    blue: 'bg-blue-700 hover:bg-blue-800'
  };
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onCancel}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-3 mb-4">
          <div className={`w-10 h-10 ${confirmColor === 'red' ? 'bg-red-100' : 'bg-amber-100'} rounded-full flex items-center justify-center flex-shrink-0`}>
            <AlertTriangle className={confirmColor === 'red' ? 'text-red-600' : 'text-amber-600'} size={22} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
            <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{message}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 btn-secondary justify-center">
            {cancelText || 'Cancelar'}
          </button>
          <button onClick={onConfirm} className={`flex-1 px-4 py-2 ${colors[confirmColor || 'blue']} text-white rounded-lg text-sm font-medium`}>
            {confirmText || 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectConOtro({ label, valor, opciones, onChange, placeholder, uppercase = true }) {
  const esOtro = valor && !opciones.includes(valor);
  const [usandoOtro, setUsandoOtro] = useState(esOtro);

  useEffect(() => {
    // Solo activa el modo "Otro" cuando hay un valor personalizado (ej: editando un registro).
    // Nunca lo desactiva por sí solo: eso hacía que al pulsar "Otro" el campo apareciera y desapareciera.
    if (valor && !opciones.includes(valor)) {
      setUsandoOtro(true);
    }
  }, [valor, opciones]);

  const handleSelectChange = (e) => {
    const v = e.target.value;
    if (v === '__OTRO__') {
      setUsandoOtro(true);
      onChange('');
    } else {
      setUsandoOtro(false);
      onChange(v);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      {!usandoOtro ? (
        <select value={opciones.includes(valor) ? valor : ''} onChange={handleSelectChange} className="input">
          <option value="">Seleccione...</option>
          {opciones.map(o => <option key={o} value={o}>{o}</option>)}
          <option value="__OTRO__">━━ Otro (escribir manualmente) ━━</option>
        </select>
      ) : (
        <div className="flex gap-2">
          <input type="text" value={valor} onChange={e => onChange(uppercase ? e.target.value.toUpperCase() : e.target.value)} className="input flex-1" placeholder={placeholder || 'Escriba el nombre'} autoFocus />
          <button type="button" onClick={() => { setUsandoOtro(false); onChange(''); }} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm flex items-center gap-1" title="Volver a la lista">
            <ChevronLeft size={14} /> Lista
          </button>
        </div>
      )}
      {usandoOtro && <p className="text-xs text-blue-600 mt-1">📝 Escribiendo manualmente (no está en la lista)</p>}
    </div>
  );
}

// ====== EMPRESAS (tabla dinámica en Supabase) ======

const EmpresasContext = React.createContext(null);

const ordenarPorNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

// Carga la tabla `empresas` una vez y la mantiene al día con Realtime.
function EmpresasProvider({ children }) {
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    try {
      const { data, error: errorDb } = await supabase.from('empresas').select('*').order('nombre');
      if (errorDb) throw errorDb;
      setEmpresas([...(data || [])].sort(ordenarPorNombre));
      setError('');
    } catch (e) {
      console.error('Error cargando empresas:', e);
      setError(e.message || 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, []);

  const reintentar = useCallback(() => { setLoading(true); recargar(); }, [recargar]);

  useEffect(() => {
    recargar();
    const subscription = supabase
      .channel('empresas_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'empresas' }, () => { recargar(); })
      .subscribe();
    return () => { subscription.unsubscribe(); };
  }, [recargar]);

  const value = useMemo(() => {
    const activas = empresas.filter(e => e.activo);
    return {
      empresas,                                                       // todas, incluye desactivadas
      activas,                                                        // Historial y Tarifario
      paraNuevoIngreso: activas.filter(e => e.visible_en_nuevo_ingreso !== false),
      loading,
      error,
      recargar,
      reintentar
    };
  }, [empresas, loading, error, recargar, reintentar]);

  return <EmpresasContext.Provider value={value}>{children}</EmpresasContext.Provider>;
}

function useEmpresas() {
  const ctx = useContext(EmpresasContext);
  if (!ctx) throw new Error('useEmpresas debe usarse dentro de <EmpresasProvider>');
  return ctx;
}

async function contarIngresosEmpresa(nombre) {
  const { count, error } = await supabase.from('ingresos').select('id', { count: 'exact', head: true }).eq('nombre_empresa', nombre);
  if (error) throw error;
  return count || 0;
}

// Para comparar nombres sin importar mayúsculas ni tildes ("SAN JOSE" = "SAN JOSÉ")
const sinTildes = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();

// Mayúsculas, sin espacios dobles ni caracteres invisibles (el caso ORBIT)
function normalizarNombreCliente(s) {
  return (s || '').normalize('NFC').replace(/[​-‍﻿ ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ====== RUT CHILENO ======

function limpiarRut(rut) {
  return (rut || '').replace(/[^0-9kK]/g, '').toUpperCase();
}

// Módulo 11: dígitos de derecha a izquierda × 2,3,4,5,6,7,2,3...; DV = 11 - (suma % 11)
function calcularDvRut(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (const d of cuerpo.split('').reverse()) {
    suma += Number(d) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  return resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
}

// Devuelve '' si el RUT es válido, o el motivo del error
function validarRut(rut) {
  const limpio = limpiarRut(rut);
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  if (!/^\d{7,8}$/.test(cuerpo)) return 'El RUT debe tener 7 u 8 dígitos más el dígito verificador (ej: 77.123.456-9).';
  if (/^(\d)\1+$/.test(cuerpo)) return 'RUT ficticio: todos los dígitos son iguales.';
  if (calcularDvRut(cuerpo) !== dv) return 'RUT inválido: el dígito verificador no corresponde.';
  return '';
}

// "771234569" → "77.123.456-9"
function formatearRut(rut) {
  const limpio = limpiarRut(rut);
  const cuerpo = limpio.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpo}-${limpio.slice(-1)}`;
}

// Dropdown con búsqueda, sin texto libre: solo se puede elegir una opción de la lista.
// ====== DATOS DE FACTURACIÓN (Mini-Fase 2.1) ======

const CONDICIONES_VENTA = ['CRÉDITO', 'CONTADO', 'TRANSFERENCIA'];

// Datos sin los cuales no se puede emitir un EDP
const CAMPOS_FACTURACION_OBLIGATORIOS = [
  { campo: 'rut', label: 'RUT' },
  { campo: 'direccion', label: 'Dirección' },
  { campo: 'giro', label: 'Giro' },
  { campo: 'comuna', label: 'Comuna' }
];

function camposFacturacionFaltantes(empresa) {
  return CAMPOS_FACTURACION_OBLIGATORIOS.filter(c => !(empresa[c.campo] || '').trim()).map(c => c.campo);
}

// Nombres de empresa con al menos un ingreso en los últimos `dias` días
async function empresasConIngresosRecientes(dias) {
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
  const PAGINA = 1000;
  const nombres = new Set();
  for (let fila = 0; ; fila += PAGINA) {
    const { data, error } = await supabase.from('ingresos').select('nombre_empresa')
      .gte('fecha_creacion', desde).order('id').range(fila, fila + PAGINA - 1);
    if (error) throw error;
    (data || []).forEach(r => nombres.add(r.nombre_empresa));
    if (!data || data.length < PAGINA) break;
  }
  return nombres;
}

function SelectBuscable({ label, valor, opciones, onChange, placeholder, loading, error, onReintentar, avisoFueraDeLista, mensajeSinResultados }) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [resaltado, setResaltado] = useState(0);
  const ref = useRef(null);
  const listaRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrarFuera = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    document.addEventListener('mousedown', cerrarFuera);
    document.addEventListener('touchstart', cerrarFuera);
    return () => {
      document.removeEventListener('mousedown', cerrarFuera);
      document.removeEventListener('touchstart', cerrarFuera);
    };
  }, [abierto]);

  const filtradas = useMemo(() => {
    const q = sinTildes(busqueda);
    return q ? opciones.filter(o => sinTildes(o).includes(q)) : opciones;
  }, [busqueda, opciones]);

  useEffect(() => { setResaltado(0); }, [busqueda, abierto]);

  useEffect(() => {
    if (!abierto || !listaRef.current) return;
    const el = listaRef.current.children[resaltado];
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [resaltado, abierto]);

  const abrir = () => { setBusqueda(''); setAbierto(true); };
  const elegir = (o) => { onChange(o); setAbierto(false); setBusqueda(''); };

  const onKeyDown = (e) => {
    if (!abierto) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); abrir(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setResaltado(i => Math.min(i + 1, filtradas.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setResaltado(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (filtradas[resaltado]) elegir(filtradas[resaltado]); }
    else if (e.key === 'Escape' || e.key === 'Tab') setAbierto(false);
  };

  if (loading) {
    return (
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
        <div className="input flex items-center gap-2 text-slate-500"><Loader2 size={16} className="animate-spin" /> Cargando empresas...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
          <span>No se pudieron cargar las empresas.</span>
          <button type="button" onClick={onReintentar} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-red-200 text-xs font-medium cursor-pointer hover:bg-red-100"><RotateCcw size={12} /> Reintentar</button>
        </div>
      </div>
    );
  }

  const fueraDeLista = valor && !opciones.includes(valor);

  return (
    <div className="relative" ref={ref}>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="text"
          autoComplete="off"
          className="input pl-9 pr-9 cursor-pointer"
          value={abierto ? busqueda : valor}
          placeholder={abierto ? (valor || 'Escriba para buscar...') : (placeholder || 'Seleccione...')}
          onFocus={abrir}
          onClick={() => { if (!abierto) abrir(); }}
          onChange={(e) => { setBusqueda(e.target.value); if (!abierto) setAbierto(true); }}
          onKeyDown={onKeyDown}
        />
        <ChevronDown size={16} className={`absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </div>
      {abierto && (
        <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg">
          {filtradas.length > 0 ? (
            <ul ref={listaRef} className="max-h-64 overflow-y-auto py-1">
              {filtradas.map((o, idx) => (
                <li
                  key={o}
                  onMouseDown={(e) => { e.preventDefault(); elegir(o); }}
                  onMouseEnter={() => setResaltado(idx)}
                  className={`px-3 py-2.5 sm:py-2 text-sm cursor-pointer flex items-center justify-between gap-2 ${idx === resaltado ? 'bg-blue-50 text-blue-900' : 'text-slate-700'}`}
                >
                  <span>{o}</span>
                  {o === valor && <Check size={14} className="text-blue-700 flex-shrink-0" />}
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-3 py-3 text-sm text-slate-600">
              <p className="font-medium text-slate-800 mb-1">Sin resultados para "{busqueda}"</p>
              <p>{mensajeSinResultados}</p>
            </div>
          )}
        </div>
      )}
      {fueraDeLista && !abierto && avisoFueraDeLista && <p className="text-xs text-amber-700 mt-1">{avisoFueraDeLista(valor)}</p>}
    </div>
  );
}

// ====== FILTRO DE EMPRESAS ======
// "Catálogo oficial": las empresas activas, pero las que comparten primera palabra
// (ej: COMTECSA C-132 / PEM 612 / SITES, SECHE / SECHE CHIQUI) se agrupan en una sola opción.
// "Variantes y Otros": cada variante específica + "Otro" (lo que no calza con ninguna activa,
// por ejemplo ingresos de empresas desactivadas).
const OTRA_EMPRESA = '__otro__';
const normalizarEmpresa = (s) => (s || '').trim().toUpperCase();

// "COMTECSA C-132" pertenece a "COMTECSA"; "CBSX" no pertenece a "CBS"
const perteneceA = (empresa, base) => {
  const e = normalizarEmpresa(empresa);
  return e === base || (e.startsWith(base) && !/[A-Z0-9ÁÉÍÓÚÑ]/.test(e.charAt(base.length)));
};

// Familias = primera palabra compartida por 2+ empresas (COMTECSA, SECHE)
function familiasDeEmpresas(nombres) {
  const conteo = {};
  nombres.forEach(n => { const p = normalizarEmpresa(n).split(' ')[0]; conteo[p] = (conteo[p] || 0) + 1; });
  return Object.keys(conteo).filter(p => conteo[p] > 1);
}

// `nombres`: empresas activas. Devuelve las opciones del multi-select y la función que evalúa cada ingreso.
function crearFiltroEmpresas(nombres) {
  const familias = familiasDeEmpresas(nombres);
  const etiquetas = new Map();
  nombres.forEach(n => etiquetas.set(normalizarEmpresa(n), n));
  const oficiales = [...new Set(nombres.map(n => familias.find(f => perteneceA(n, f)) || normalizarEmpresa(n)))]
    .sort((a, b) => a.localeCompare(b, 'es'));
  const variantes = [...etiquetas.keys()].filter(n => !oficiales.includes(n)).sort((a, b) => a.localeCompare(b, 'es'));

  const opciones = [
    ...oficiales.map(e => ({ value: e, label: etiquetas.get(e) || e, group: 'Catálogo oficial' })),
    ...variantes.map(v => ({ value: v, label: etiquetas.get(v), group: 'Variantes y Otros' })),
    { value: OTRA_EMPRESA, label: 'Otro', group: 'Variantes y Otros' }
  ];

  const coincide = (empresa, seleccion) => {
    if (seleccion === OTRA_EMPRESA) return !oficiales.some(b => perteneceA(empresa, b));
    if (oficiales.includes(seleccion)) return perteneceA(empresa, seleccion);
    return normalizarEmpresa(empresa) === seleccion;
  };

  return { opciones, coincide };
}

const etiquetaEmpresa = (v) => v === OTRA_EMPRESA ? 'Otro' : v;

const ESTADOS_OPCIONES = [
  { value: 'en_proceso', label: 'En proceso' },
  { value: 'entregado', label: 'Entregado' }
];

// Dropdown con checkboxes. `opciones`: [{ value, label, group? }]. `onChange` recibe un updater (prev => next).
function MultiSelect({ icon, label, placeholder, opciones, seleccion, onChange, femenino = false }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrarFuera = (e) => { if (ref.current && !ref.current.contains(e.target)) setAbierto(false); };
    const cerrarEsc = (e) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', cerrarFuera);
    document.addEventListener('touchstart', cerrarFuera);
    document.addEventListener('keydown', cerrarEsc);
    return () => {
      document.removeEventListener('mousedown', cerrarFuera);
      document.removeEventListener('touchstart', cerrarFuera);
      document.removeEventListener('keydown', cerrarEsc);
    };
  }, [abierto]);

  const toggle = (v) => onChange(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]);

  let texto = placeholder;
  if (seleccion.length === 1) texto = (opciones.find(o => o.value === seleccion[0]) || {}).label || seleccion[0];
  else if (seleccion.length > 1) texto = `${label} (${seleccion.length} ${femenino ? 'seleccionadas' : 'seleccionados'})`;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAbierto(a => !a)}
        className={`input inline-flex items-center gap-2 text-left cursor-pointer ${seleccion.length ? 'border-blue-400 bg-blue-50' : ''}`}
      >
        {icon && <span className="text-slate-400 flex-shrink-0">{icon}</span>}
        <span className={`flex-1 truncate ${seleccion.length ? 'text-blue-900 font-medium' : 'text-slate-700'}`}>{texto}</span>
        <ChevronDown size={16} className={`text-slate-400 flex-shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg">
          <div className="max-h-72 overflow-y-auto py-1">
            {opciones.map((o, idx) => (
              <React.Fragment key={o.value}>
                {o.group && o.group !== (opciones[idx - 1] || {}).group && (
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 border-t first:border-t-0 border-slate-100">{o.group}</p>
                )}
                <label className="flex items-center gap-2.5 px-3 py-2.5 sm:py-2 cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={seleccion.includes(o.value)} onChange={() => toggle(o.value)} className="w-4 h-4 rounded text-blue-600 flex-shrink-0" />
                  <span className="text-sm text-slate-700">{o.label}</span>
                </label>
              </React.Fragment>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-slate-200 bg-slate-50 rounded-b-lg">
            <button type="button" onClick={() => onChange(() => [])} className="text-xs text-blue-700 hover:text-blue-900 cursor-pointer disabled:text-slate-400" disabled={!seleccion.length}>Limpiar</button>
            <button type="button" onClick={() => setAbierto(false)} className="inline-flex items-center px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium cursor-pointer">Listo</button>
          </div>
        </div>
      )}
    </div>
  );
}

// Item de servicio/equipamiento con cantidad opcional inline
function CheckItemConCantidad({ item, marcado, cantidad, onToggle, onChangeCantidad }) {
  return (
    <div className={`rounded-lg border transition-colors ${marcado ? 'bg-blue-50 border-blue-200' : 'border-slate-200 hover:bg-slate-50'}`}>
      <div className="flex items-center gap-2 px-3 py-2 flex-wrap">
        <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
          <input type="checkbox" checked={marcado} onChange={onToggle} className="w-4 h-4 rounded text-blue-600 flex-shrink-0" />
          <span className="text-sm text-slate-700">{item.nombre}</span>
        </label>
        {marcado && item.requiereCantidad && (
          <div className="flex items-center gap-1 flex-shrink-0">
            <input
              type="number"
              step={item.tipo === 'decimal' ? '0.1' : '1'}
              min="0"
              value={cantidad || ''}
              onChange={e => onChangeCantidad(e.target.value)}
              className="w-20 px-2 py-1 border border-blue-300 rounded text-sm bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-200 outline-none"
              placeholder="0"
            />
            <span className="text-xs text-blue-700 font-medium">{item.unidad}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LuandiApp() {
  return (
    <EmpresasProvider>
      <LuandiAppContenido />
    </EmpresasProvider>
  );
}

function LuandiAppContenido() {
  const { empresas, activas } = useEmpresas();
  const [view, setView] = useState('home');
  const [ingresos, setIngresos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [conectado, setConectado] = useState(true);
  const [selectedIngreso, setSelectedIngreso] = useState(null);
  const [mostrarLoginAdmin, setMostrarLoginAdmin] = useState(false);
  const [filterPatente, setFilterPatente] = useState('');
  // Filtros multi-select: arreglo vacío = sin filtro
  const [filterEmpresas, setFilterEmpresas] = useState([]);
  const [filterTipos, setFilterTipos] = useState([]);
  const [filterEstados, setFilterEstados] = useState([]);
  const [filterServicios, setFilterServicios] = useState([]);
  const [filterEquipamientos, setFilterEquipamientos] = useState([]);
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState(getPeriodoKey(new Date()));
  const [mostrarSelectorPeriodo, setMostrarSelectorPeriodo] = useState(false);
  const [toast, setToast] = useState(null);
  const [alertModal, setAlertModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  // Todas las columnas EXCEPTO las firmas (que son imágenes pesadas).
  // Traerlas todas juntas hacía que la respuesta superara el límite de Supabase (error 500).
  const COLUMNAS_LISTA = [
    'id', 'n_control', 'nombre_empresa', 'patente', 'tipo_vehiculo', 'marca', 'modelo', 'kilometraje',
    'servicios', 'servicios_otros', 'equipamiento', 'equipamiento_otros',
    'cantidad_adblue_litros', 'cantidad_cunas', 'cantidad_piola_cunas', 'cantidad_porta_cunas',
    'cantidad_checkpoint', 'cantidad_focos_mineros', 'cantidad_mallas_elasticas',
    'cantidad_cinta_metros', 'cantidad_focos_traseros', 'cantidad_faroles_delanteros',
    'cliente_entrega_fecha', 'cliente_entrega_hora', 'cliente_entrega_persona',
    'cliente_entrega_sin_firma', 'cliente_entrega_motivo_sin_firma',
    'luandi_recibe_fecha', 'luandi_recibe_hora', 'luandi_recibe_persona',
    'luandi_entrega_fecha', 'luandi_entrega_hora', 'luandi_entrega_persona',
    'cliente_recibe_fecha', 'cliente_recibe_hora', 'cliente_recibe_persona',
    'observaciones', 'observaciones_entrega', 'estado', 'fecha_creacion'
  ].join(',');

  const cargarIngresos = async () => {
    try {
      // Supabase entrega máximo 1.000 filas por consulta: se pide por páginas hasta traer todo
      const PAGINA = 1000;
      let filas = [];
      for (let desde = 0; ; desde += PAGINA) {
        const { data, error } = await supabase.from('ingresos').select(COLUMNAS_LISTA)
          .order('fecha_creacion', { ascending: false }).order('id', { ascending: false })
          .range(desde, desde + PAGINA - 1);
        if (error) throw error;
        filas = filas.concat(data || []);
        if (!data || data.length < PAGINA) break;
      }
      setIngresos(filas.map(dbToApp));
      setConectado(true);
    } catch (e) {
      console.error('Error cargando ingresos:', e);
      setConectado(false);
      showToast('Error al cargar datos. Revise su conexión.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Trae las firmas de UN ingreso (solo cuando se necesitan: ver, editar, entregar, PDF)
  const cargarFirmas = async (ingreso) => {
    if (!ingreso) return ingreso;
    if (ingreso.firmas_cargadas) return ingreso;
    try {
      const { data, error } = await supabase
        .from('ingresos')
        .select('cliente_entrega_firma,cliente_recibe_firma')
        .eq('id', ingreso.id)
        .single();
      if (error) throw error;
      return {
        ...ingreso,
        cliente_entrega_firma: data.cliente_entrega_firma || '',
        cliente_recibe_firma: data.cliente_recibe_firma || '',
        firmas_cargadas: true
      };
    } catch (e) {
      console.error('Error cargando firmas:', e);
      showToast('No se pudieron cargar las firmas de este registro', 'error');
      return ingreso;
    }
  };

  // Trae las firmas de VARIOS ingresos, en lotes, para el PDF de respaldos
  const cargarFirmasLote = async (lista) => {
    const pendientes = lista.filter(i => !i.firmas_cargadas);
    if (pendientes.length === 0) return lista;
    const mapa = new Map();
    const TAM_LOTE = 40;
    for (let k = 0; k < pendientes.length; k += TAM_LOTE) {
      const ids = pendientes.slice(k, k + TAM_LOTE).map(i => i.id);
      const { data, error } = await supabase
        .from('ingresos')
        .select('id,cliente_entrega_firma,cliente_recibe_firma')
        .in('id', ids);
      if (error) throw error;
      (data || []).forEach(r => mapa.set(r.id, r));
    }
    return lista.map(i => {
      const r = mapa.get(i.id);
      if (!r) return i;
      return {
        ...i,
        cliente_entrega_firma: r.cliente_entrega_firma || '',
        cliente_recibe_firma: r.cliente_recibe_firma || '',
        firmas_cargadas: true
      };
    });
  };

  useEffect(() => {
    cargarIngresos();
    const subscription = supabase
      .channel('ingresos_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ingresos' }, () => { cargarIngresos(); })
      .subscribe();
    return () => { subscription.unsubscribe(); };
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const showAlert = (title, message) => setAlertModal({ title, message });

  const abrirModuloEDP = () => {
    if (tieneSesionAdmin()) setView('edp');
    else setMostrarLoginAdmin(true);
  };

  const cerrarSesionAdmin = () => {
    try { sessionStorage.removeItem('admin_auth'); } catch (e) { /* sin sessionStorage */ }
    setView('home');
    showToast('Sesión admin cerrada', 'info');
  };
  const showConfirm = (config) => setConfirmModal(config);

  const obtenerSiguienteNumero = async () => {
    const { data, error } = await supabase.rpc('siguiente_n_control');
    if (error) throw error;
    return data;
  };

  const guardarIngreso = async (data) => {
    setSaving(true);
    try {
      if (data.id) {
        const { id, ...resto } = data;
        const { error } = await supabase.from('ingresos').update(appToDb(resto)).eq('id', id);
        if (error) throw error;
        showToast('Registro actualizado correctamente');
      } else {
        const n_control = await obtenerSiguienteNumero();
        const nuevo = appToDb({ ...data, n_control, estado: 'en_proceso' });
        const { error } = await supabase.from('ingresos').insert(nuevo);
        if (error) throw error;
        showToast(`Ingreso N°${n_control} registrado correctamente`);
      }
      await cargarIngresos();
      setView('historial');
    } catch (e) {
      console.error('Error guardando:', e);
      showToast('Error al guardar: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const cerrarEntrega = async (data) => {
    setSaving(true);
    try {
      const { id, ...resto } = data;
      const { error } = await supabase.from('ingresos').update(appToDb({ ...resto, estado: 'entregado' })).eq('id', id);
      if (error) throw error;
      showToast(`Entrega N°${data.n_control} registrada correctamente`);
      await cargarIngresos();
      setView('historial');
    } catch (e) {
      console.error('Error en entrega:', e);
      showToast('Error al registrar entrega: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const eliminarIngreso = async (id) => {
    showConfirm({
      title: '¿Eliminar registro?',
      message: 'Esta acción no se puede deshacer. El registro se eliminará permanentemente de la base de datos.',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      confirmColor: 'red',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          const { error } = await supabase.from('ingresos').delete().eq('id', id);
          if (error) throw error;
          showToast('Registro eliminado', 'info');
          await cargarIngresos();
        } catch (e) {
          showToast('Error al eliminar: ' + e.message, 'error');
        }
      },
      onCancel: () => setConfirmModal(null)
    });
  };

  const revertirEstado = async (ingreso) => {
    showConfirm({
      title: '¿Revertir entrega?',
      message: `El ingreso N°${ingreso.n_control} volverá al estado "En proceso".\n\nLas firmas y datos de entrega se conservarán por si necesita re-confirmar la entrega más adelante.\n\n¿Continuar?`,
      confirmText: 'Sí, revertir',
      cancelText: 'Cancelar',
      confirmColor: 'amber',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          const { error } = await supabase.from('ingresos').update({ estado: 'en_proceso' }).eq('id', ingreso.id);
          if (error) throw error;
          showToast(`Ingreso N°${ingreso.n_control} revertido a "En proceso"`, 'info');
          await cargarIngresos();
        } catch (e) {
          showToast('Error al revertir: ' + e.message, 'error');
        }
      },
      onCancel: () => setConfirmModal(null)
    });
  };

  const periodosDisponibles = (() => {
    const map = new Map();
    ingresos.forEach(i => {
      const key = getPeriodoKey(i.fecha_creacion);
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([key, count]) => ({ key, count, label: getPeriodoLabel(key) }))
      .sort((a, b) => b.key.localeCompare(a.key));
  })();

  const ingresosDelPeriodo = ingresos.filter(i => getPeriodoKey(i.fecha_creacion) === periodoSeleccionado);

  const filtroEmpresas = useMemo(() => crearFiltroEmpresas(activas.map(e => e.nombre)), [activas]);
  const opcionesEmpresa = filtroEmpresas.opciones;

  // Aviso (solo consola) si algún ingreso tiene una empresa que no existe en la tabla `empresas`
  const avisoEmpresasRef = useRef('');
  useEffect(() => {
    if (!empresas.length || !ingresos.length) return;
    const conocidas = new Set(empresas.map(e => e.nombre));
    const faltantes = [...new Set(ingresos.map(i => i.nombre_empresa).filter(n => n && !conocidas.has(n)))].sort();
    const clave = faltantes.join('|');
    if (faltantes.length && clave !== avisoEmpresasRef.current) {
      console.warn('[Luandi] Ingresos con empresa que no existe en la tabla "empresas" (se muestran igual, pero no se filtran bien):', faltantes);
    }
    avisoEmpresasRef.current = clave;
  }, [empresas, ingresos]);

  // Dentro de un filtro = OR; entre filtros = AND
  const ingresosFiltrados = ingresosDelPeriodo.filter(i => {
    const matchPatente = !filterPatente || limpiarPatente(i.patente).includes(limpiarPatente(filterPatente));
    const matchEmpresa = !filterEmpresas.length || filterEmpresas.some(s => filtroEmpresas.coincide(i.nombre_empresa, s));
    const matchTipo = !filterTipos.length || filterTipos.includes(i.tipo_vehiculo);
    const matchEstado = !filterEstados.length || filterEstados.includes(i.estado);
    const matchServicio = !filterServicios.length || filterServicios.some(s => (i.servicios || []).includes(s));
    const matchEquipamiento = !filterEquipamientos.length || filterEquipamientos.some(s => (i.equipamiento || []).includes(s));
    return matchPatente && matchEmpresa && matchTipo && matchEstado && matchServicio && matchEquipamiento;
  });

  // 1-2 seleccionados → sus nombres; 3+ → resumen "3_empresas"
  const parteArchivo = (valores, etiqueta, sustantivo, prefijo = '') => {
    const texto = valores.length <= 2 ? valores.map(etiqueta).join('_') : `${valores.length}_${sustantivo}`;
    return prefijo + texto.replace(/[^a-zA-Z0-9]/g, '_');
  };

  const filtrosActivos = () => {
    const partes = [];
    if (filterEmpresas.length) partes.push(parteArchivo(filterEmpresas, etiquetaEmpresa, 'empresas'));
    if (filterTipos.length) partes.push(parteArchivo(filterTipos, t => t, 'tipos'));
    if (filterPatente) partes.push(filterPatente.replace(/[^a-zA-Z0-9]/g, '_'));
    if (filterEstados.length === 1) partes.push(filterEstados[0] === 'entregado' ? 'Entregados' : 'EnProceso');
    if (filterServicios.length) partes.push(parteArchivo(filterServicios, s => s, 'servicios', 'Serv_'));
    if (filterEquipamientos.length) partes.push(parteArchivo(filterEquipamientos, s => s, 'equipamientos', 'Equip_'));
    return partes.join('_');
  };

  const construirFilaCSV = (i) => [
    i.n_control,
    new Date(i.fecha_creacion).toLocaleDateString('es-CL'),
    i.estado === 'entregado' ? 'Entregado' : 'En proceso',
    i.nombre_empresa || '',
    formatPatente(i.patente),
    i.tipo_vehiculo || '',
    i.marca || '',
    i.modelo || '',
    i.kilometraje || '',
    [...(i.servicios || []), i.servicios_otros].filter(Boolean).join('; '),
    [...(i.equipamiento || []), i.equipamiento_otros].filter(Boolean).join('; '),
    i.cantidad_adblue_litros || '',
    i.cantidad_cunas || '',
    i.cantidad_piola_cunas || '',
    i.cantidad_porta_cunas || '',
    i.cantidad_checkpoint || '',
    i.cantidad_focos_mineros || '',
    i.cantidad_mallas_elasticas || '',
    i.cantidad_cinta_metros || '',
    i.cantidad_focos_traseros || '',
    i.cantidad_faroles_delanteros || '',
    i.cliente_entrega_fecha || '',
    i.cliente_entrega_hora || '',
    i.cliente_entrega_persona || '',
    i.luandi_recibe_persona || '',
    i.luandi_entrega_fecha || '',
    i.luandi_entrega_hora || '',
    i.luandi_entrega_persona || '',
    i.cliente_recibe_persona || '',
    (i.observaciones || '').replace(/\n/g, ' ')
  ];

  const HEADERS_CSV = [
    'N°Control', 'Fecha Creación', 'Estado', 'Empresa', 'Patente', 'Tipo Vehículo', 'Marca', 'Modelo', 'Kilometraje',
    'Servicios', 'Equipamiento',
    'Adblue (L)', 'Cuñas (un)', 'Piola Cuñas (un)', 'Porta Cuñas (un)', 'Checkpoint (un)', 'Focos Mineros (un)', 'Mallas Elásticas (un)',
    'Cinta Reflectante (m)', 'Focos Traseros (un)', 'Faroles Delanteros (un)',
    'Fecha Ingreso Cliente', 'Hora Ingreso Cliente', 'Entregado por (cliente)', 'Recibido por (Luandi)',
    'Fecha Entrega Cliente', 'Hora Entrega Cliente', 'Entregado por (Luandi)', 'Recibido por (cliente)',
    'Observaciones'
  ];

  const exportarCSV = (ingresosList, filename) => {
    if (ingresosList.length === 0) {
      showToast('No hay registros para exportar', 'info');
      return;
    }
    descargarCSV([HEADERS_CSV, ...ingresosList.map(construirFilaCSV)], filename);
    showToast(`${ingresosList.length} registros exportados`);
  };

  const exportarExcelFiltrado = () => {
    const periodoLabel = getPeriodoLabel(periodoSeleccionado).replace(' ', '_');
    const filtros = filtrosActivos();
    exportarCSV(ingresosFiltrados, `Luandi_Ingresos_${periodoLabel}${filtros ? '_' + filtros : ''}.csv`);
  };

  const exportarExcelTodo = () => {
    exportarCSV(ingresos, `Luandi_Ingresos_Completo_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const generarPDF = (ingreso) => {
    const win = window.open('', '_blank');
    if (!win) { showToast('Permita ventanas emergentes para descargar el PDF', 'error'); return; }
    win.document.write(generarHTMLReporte(ingreso));
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  const generarPDFRespaldosFiltrados = async () => {
    if (ingresosFiltrados.length === 0) {
      showToast('No hay registros con los filtros aplicados', 'info');
      return;
    }
    const win = window.open('', '_blank');
    if (!win) { showToast('Permita ventanas emergentes para descargar el PDF', 'error'); return; }
    win.document.write('<p style="font-family:Arial;padding:20px">Preparando respaldos, espere un momento...</p>');
    try {
      showToast('Cargando firmas de los registros...', 'info');
      const conFirmas = await cargarFirmasLote(ingresosFiltrados);
      const ordenados = [...conFirmas].sort((a, b) => a.n_control - b.n_control);
      win.document.open();
      win.document.write(generarHTMLRespaldosMes(ordenados, getPeriodoLabel(periodoSeleccionado), {
        empresas: filterEmpresas.map(etiquetaEmpresa), tipos: filterTipos, servicios: filterServicios, equipamientos: filterEquipamientos
      }));
      win.document.close();
      setTimeout(() => win.print(), 800);
    } catch (e) {
      console.error('Error preparando respaldos:', e);
      win.close();
      showToast('Error al preparar los respaldos: ' + e.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-700 mb-3" size={32} />
          <p className="text-slate-600 text-sm">Cargando datos desde la nube...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
              <Car className="text-white" size={22} />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-base sm:text-lg leading-tight">LUANDI SERVICIOS</h1>
              <p className="text-xs text-slate-500 hidden sm:block">Control de Ingreso y Entrega de Vehículos</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-1 text-xs ${conectado ? 'text-green-600' : 'text-red-600'}`}>
              {conectado ? <Cloud size={14} /> : <CloudOff size={14} />}
              <span className="hidden sm:inline">{conectado ? 'En línea' : 'Sin conexión'}</span>
            </div>
            {view !== 'home' && (
              <button onClick={() => setView('home')} className="text-sm text-slate-600 hover:text-slate-900 flex items-center gap-1">
                <ChevronLeft size={16} /> <span className="hidden sm:inline">Inicio</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {toast && (
        <div className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm font-medium max-w-md ${
          toast.type === 'success' ? 'bg-green-600 text-white' :
          toast.type === 'error' ? 'bg-red-600 text-white' :
          'bg-slate-700 text-white'
        }`}>
          {toast.type === 'success' && <CheckCircle2 size={18} />}
          {toast.type === 'error' && <AlertCircle size={18} />}
          {toast.message}
        </div>
      )}

      {saving && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg shadow-lg bg-blue-700 text-white text-sm flex items-center gap-2">
          <Loader2 size={16} className="animate-spin" /> Guardando...
        </div>
      )}

      {alertModal && <AlertModal title={alertModal.title} message={alertModal.message} onClose={() => setAlertModal(null)} />}
      {confirmModal && <ConfirmModal {...confirmModal} />}
      {mostrarLoginAdmin && (
        <LoginAdminModal onSuccess={() => { setMostrarLoginAdmin(false); setView('edp'); }} onClose={() => setMostrarLoginAdmin(false)} />
      )}
      {mostrarSelectorPeriodo && (
        <SelectorPeriodo periodos={periodosDisponibles} periodoActual={periodoSeleccionado} onSelect={(p) => { setPeriodoSeleccionado(p); setMostrarSelectorPeriodo(false); }} onClose={() => setMostrarSelectorPeriodo(false)} />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {view === 'home' && (
          <HomeView ingresos={ingresos} ingresosDelPeriodo={ingresosDelPeriodo} periodoLabel={getPeriodoLabel(periodoSeleccionado)} onNuevo={() => { setSelectedIngreso(null); setView('nuevo'); }} onHistorial={() => setView('historial')} onExportar={exportarExcelTodo} onModuloEDP={abrirModuloEDP} />
        )}
        {view === 'nuevo' && (
          <FormularioIngreso ingreso={selectedIngreso} onGuardar={guardarIngreso} onCancelar={() => setView(selectedIngreso ? 'historial' : 'home')} saving={saving} showAlert={showAlert} showToast={showToast} />
        )}
        {view === 'historial' && (
          <HistorialView
            ingresos={ingresosFiltrados}
            totalDelPeriodo={ingresosDelPeriodo.length}
            periodoLabel={getPeriodoLabel(periodoSeleccionado)}
            esMesActual={periodoSeleccionado === getPeriodoKey(new Date())}
            filterPatente={filterPatente}
            opcionesEmpresa={opcionesEmpresa}
            filterEmpresas={filterEmpresas}
            filterTipos={filterTipos}
            filterEstados={filterEstados}
            filterServicios={filterServicios}
            filterEquipamientos={filterEquipamientos}
            setFilterPatente={setFilterPatente}
            setFilterEmpresas={setFilterEmpresas}
            setFilterTipos={setFilterTipos}
            setFilterEstados={setFilterEstados}
            setFilterServicios={setFilterServicios}
            setFilterEquipamientos={setFilterEquipamientos}
            onAbrirSelector={() => setMostrarSelectorPeriodo(true)}
            onVer={async (i) => { setSelectedIngreso(await cargarFirmas(i)); setView('detalle'); }}
            onEntregar={async (i) => { setSelectedIngreso(await cargarFirmas(i)); setView('entrega'); }}
            onEditar={async (i) => { setSelectedIngreso(await cargarFirmas(i)); setView('nuevo'); }}
            onRevertir={revertirEstado}
            onEliminar={eliminarIngreso}
            onExportarPeriodo={exportarExcelFiltrado}
            onPDFRespaldos={generarPDFRespaldosFiltrados}
            onNuevo={() => { setSelectedIngreso(null); setView('nuevo'); }}
          />
        )}
        {view === 'detalle' && selectedIngreso && (
          <DetalleView ingreso={selectedIngreso} onVolver={() => setView('historial')} onPDF={async () => { const c = await cargarFirmas(selectedIngreso); setSelectedIngreso(c); generarPDF(c); }} onEntregar={async () => { setSelectedIngreso(await cargarFirmas(selectedIngreso)); setView('entrega'); }} onEditar={async () => { setSelectedIngreso(await cargarFirmas(selectedIngreso)); setView('nuevo'); }} onRevertir={() => revertirEstado(selectedIngreso)} />
        )}
        {view === 'edp' && (
          <ModuloEDPView onCerrarSesion={cerrarSesionAdmin} showToast={showToast} />
        )}
        {view === 'entrega' && selectedIngreso && (
          <FormularioEntrega ingreso={selectedIngreso} onGuardar={cerrarEntrega} onCancelar={() => setView('historial')} saving={saving} showAlert={showAlert} />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-xs text-slate-500">
          <p className="font-medium">Luandi Servicios SPA</p>
          <p>Manzana 10, Sitio 11, Barrio Industrial Puerto Seco · Fono: 963458567</p>
          <p>contacto@luandiservicios.com · www.luandiservicios.com</p>
        </div>
      </footer>
    </div>
  );
}

// ====== MÓDULO EDP (Fase 1: login admin + tarifario) ======

// Los clientes del tarifario son las empresas de la tabla `empresas` (useEmpresas)

// Categorías de cobro (distintas de TIPOS_VEHICULO; "Camion" va sin tilde)
const CATEGORIAS_TARIFARIO = ['Camioneta', 'Camion', 'Minibus', 'Bus'];

const MAX_INTENTOS_ADMIN = 3;
const BLOQUEO_ADMIN_MS = 30000;

function leerSesion(clave) {
  try { return sessionStorage.getItem(clave); } catch (e) { return null; }
}

function guardarSesion(clave, valor) {
  try { sessionStorage.setItem(clave, valor); } catch (e) { /* sin sessionStorage */ }
}

function tieneSesionAdmin() {
  return leerSesion('admin_auth') === 'true';
}

async function sha256Hex(texto) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function descargarCSV(filas, filename) {
  const csv = filas.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatCLP(valor) {
  return '$' + Number(valor).toLocaleString('es-CL');
}

function claveTarifa(cliente, categoria, servicio) {
  return `${cliente}|${categoria}|${servicio}`;
}

function LoginAdminModal({ onSuccess, onClose }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [intentos, setIntentos] = useState(() => parseInt(leerSesion('admin_intentos') || '0', 10));
  const [bloqueadoHasta, setBloqueadoHasta] = useState(() => parseInt(leerSesion('admin_bloqueo_hasta') || '0', 10));
  const [ahora, setAhora] = useState(Date.now());

  const segundosRestantes = Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000));
  const bloqueado = segundosRestantes > 0;

  useEffect(() => {
    if (!bloqueado) return;
    const timer = setInterval(() => setAhora(Date.now()), 500);
    return () => clearInterval(timer);
  }, [bloqueado]);

  const verificar = async (e) => {
    e.preventDefault();
    if (bloqueado || verificando || !password) return;
    setVerificando(true);
    setError('');
    try {
      const [hash, { data, error: errorDb }] = await Promise.all([
        sha256Hex(password),
        supabase.from('admin_sessions').select('password_hash').order('id').limit(1)
      ]);
      if (errorDb) throw errorDb;
      if (!data || data.length === 0) throw new Error('No hay contraseña admin configurada en la base de datos.');

      if (hash === data[0].password_hash) {
        guardarSesion('admin_auth', 'true');
        guardarSesion('admin_intentos', '0');
        onSuccess();
        return;
      }

      const nuevosIntentos = intentos + 1;
      if (nuevosIntentos >= MAX_INTENTOS_ADMIN) {
        const hasta = Date.now() + BLOQUEO_ADMIN_MS;
        setBloqueadoHasta(hasta);
        setAhora(Date.now());
        setIntentos(0);
        guardarSesion('admin_bloqueo_hasta', String(hasta));
        guardarSesion('admin_intentos', '0');
        setError(`Demasiados intentos fallidos. Espere ${BLOQUEO_ADMIN_MS / 1000} segundos.`);
      } else {
        setIntentos(nuevosIntentos);
        guardarSesion('admin_intentos', String(nuevosIntentos));
        const quedan = MAX_INTENTOS_ADMIN - nuevosIntentos;
        setError(`Contraseña incorrecta. Le ${quedan === 1 ? 'queda 1 intento' : `quedan ${quedan} intentos`}.`);
      }
      setPassword('');
    } catch (err) {
      setError('No se pudo verificar la contraseña: ' + err.message);
    } finally {
      setVerificando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={verificar} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <KeyRound className="text-blue-700" size={20} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 text-lg">Acceso Módulo EDP</h3>
            <p className="text-sm text-slate-600 mt-1">Ingrese la contraseña de administrador.</p>
          </div>
        </div>
        <input
          type="password"
          autoFocus
          className="input mb-2"
          placeholder="Contraseña"
          value={password}
          disabled={bloqueado || verificando}
          onChange={e => setPassword(e.target.value)}
        />
        {bloqueado ? (
          <p className="text-sm text-amber-700 mb-3 flex items-center gap-1"><Lock size={14} /> Bloqueado. Reintente en {segundosRestantes} s.</p>
        ) : error ? (
          <p className="text-sm text-red-600 mb-3">{error}</p>
        ) : <div className="mb-3" />}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 btn-secondary justify-center">Cancelar</button>
          <button type="submit" disabled={bloqueado || verificando || !password} className="flex-1 btn-primary justify-center disabled:opacity-50 disabled:cursor-not-allowed">
            {verificando ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Ingresar
          </button>
        </div>
      </form>
    </div>
  );
}

function ModuloEDPView({ onCerrarSesion, showToast }) {
  const { activas } = useEmpresas();
  const [seccion, setSeccion] = useState('tablero');
  // Tarifario cacheado: { 'CLIENTE|Categoria|Servicio': precio | null }
  const [tarifas, setTarifas] = useState({});
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const cargarTarifas = async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const { data, error } = await supabase.from('clientes_tarifas').select('cliente, categoria_vehiculo, servicio, precio_neto').range(0, 4999);
      if (error) throw error;
      const mapa = {};
      data.forEach(t => { mapa[claveTarifa(t.cliente, t.categoria_vehiculo, t.servicio)] = t.precio_neto; });
      setTarifas(mapa);
    } catch (e) {
      setErrorCarga(e.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarTarifas(); }, []);

  // Aviso de datos de facturación incompletos: clientes activos con ingresos en los últimos 60 días.
  // "Más tarde" lo oculta solo hasta volver a entrar al módulo.
  const [recientes, setRecientes] = useState(null); // Set de nombres, null = cargando o error
  const [avisoOculto, setAvisoOculto] = useState(false);
  const [listaAbierta, setListaAbierta] = useState(false);
  const [editando, setEditando] = useState(null); // empresa abierta desde la lista

  useEffect(() => {
    empresasConIngresosRecientes(60).then(setRecientes).catch(e => console.warn('No se pudo revisar datos de facturación:', e));
  }, []);

  // Se recalcula solo cuando cambia `activas` (al guardar un cliente o por Realtime)
  const incompletos = useMemo(() => {
    if (!recientes) return [];
    return activas
      .filter(e => recientes.has(e.nombre))
      .map(e => ({ empresa: e, faltantes: camposFacturacionFaltantes(e) }))
      .filter(x => x.faltantes.length > 0);
  }, [activas, recientes]);

  const conPrecio = Object.values(tarifas).filter(v => v != null).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {seccion !== 'tablero' && (
            <button onClick={() => setSeccion('tablero')} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer" title="Volver al tablero">
              <ChevronLeft size={20} />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{seccion === 'tarifario' ? 'Tarifario' : 'Módulo EDP'}</h2>
            <p className="text-sm text-slate-500">{seccion === 'tarifario' ? 'Precios netos por cliente, categoría y servicio' : 'Estados de pago por cliente'}</p>
          </div>
        </div>
        <button onClick={onCerrarSesion} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
          <LogOut size={16} /> Cerrar sesión admin
        </button>
      </div>

      {cargando ? (
        <div className="flex items-center justify-center py-16 text-slate-500 gap-2"><Loader2 className="animate-spin" size={20} /> Cargando tarifario...</div>
      ) : errorCarga ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-700">
          <p className="font-semibold mb-1">No se pudo cargar el tarifario</p>
          <p className="mb-3">{errorCarga}</p>
          <button onClick={cargarTarifas} className="btn-secondary">Reintentar</button>
        </div>
      ) : seccion === 'tablero' ? (
        <div className="space-y-4">
          {incompletos.length > 0 && !avisoOculto && (
            <div className="bg-orange-50 border border-orange-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-start gap-2 flex-1 text-sm text-orange-900">
                <AlertTriangle size={20} className="text-orange-600 flex-shrink-0" />
                <span>Hay <strong>{incompletos.length}</strong> {incompletos.length === 1 ? 'cliente con ingresos recientes que necesita' : 'clientes con ingresos recientes que necesitan'} completar datos para generar EDP</span>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => setListaAbierta(true)} className="inline-flex items-center px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium cursor-pointer">Ver lista</button>
                <button onClick={() => setAvisoOculto(true)} className="inline-flex items-center px-3 py-2 rounded-lg border border-orange-300 bg-white text-orange-800 hover:bg-orange-100 text-sm font-medium cursor-pointer">Más tarde</button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ActionCard onClick={() => setSeccion('tarifario')} icon={<DollarSign size={28} />} title="Tarifario" description={`${conPrecio} precios cargados · ${activas.length} clientes activos`} primary />
            <ActionCard onClick={() => showToast('Generar EDP: Mini-Fase 2.2 próximamente', 'info')} icon={<FileText size={28} />} title="Generar EDP" description="Mini-Fase 2.2 próximamente - Base infraestructura lista ✓" />
            <ActionCard onClick={() => showToast('Historial EDPs: disponible en Fase 2', 'info')} icon={<History size={28} />} title="Historial EDPs" description="Disponible en Fase 2" />
          </div>
        </div>
      ) : (
        <TarifarioView tarifas={tarifas} setTarifas={setTarifas} showToast={showToast} />
      )}

      {listaAbierta && !editando && incompletos.length > 0 && (
        <ClientesIncompletosModal
          incompletos={incompletos}
          onElegir={setEditando}
          onClose={() => setListaAbierta(false)}
        />
      )}
      {editando && (
        <ClienteFormModal
          empresa={editando.empresa}
          resaltar={editando.faltantes}
          onGuardado={(nombre) => { showToast(`Datos de ${nombre} guardados`); setEditando(null); }}
          onClose={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function ClientesIncompletosModal({ incompletos, onElegir, onClose }) {
  const etiqueta = (campo) => CAMPOS_FACTURACION_OBLIGATORIOS.find(c => c.campo === campo)?.label || campo;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <AlertTriangle size={20} className="text-orange-600" /> Datos de facturación incompletos
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer" title="Cerrar"><X size={18} /></button>
        </div>
        <p className="text-sm text-slate-500 mb-4">Clientes con ingresos en los últimos 60 días. Haz click en uno para completar sus datos.</p>
        <ul className="space-y-2">
          {incompletos.map(({ empresa, faltantes }) => (
            <li key={empresa.id}>
              <button onClick={() => onElegir({ empresa, faltantes })} className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 hover:border-orange-300 hover:bg-orange-50 cursor-pointer">
                <span className="block text-sm font-medium text-slate-900">{empresa.nombre}</span>
                <span className="block text-xs text-orange-700">Falta: {faltantes.map(etiqueta).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function TarifarioView({ tarifas, setTarifas, showToast }) {
  const { empresas, activas, loading: cargandoEmpresas, error: errorEmpresas, reintentar } = useEmpresas();
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const [cliente, setCliente] = useState('');
  const [mostrarDuplicar, setMostrarDuplicar] = useState(false);
  const [clienteForm, setClienteForm] = useState(null); // null | { empresa: null (nuevo) | objeto (editar) }

  const lista = mostrarDesactivados ? empresas : activas;
  const empresaSel = empresas.find(e => e.nombre === cliente);
  const desactivadas = empresas.length - activas.length;

  // Si el cliente seleccionado deja de estar en la lista (desactivado, eliminado), se elige el primero
  useEffect(() => {
    if (!lista.some(e => e.nombre === cliente)) setCliente(lista[0]?.nombre || '');
  }, [lista, cliente]);

  const guardarPrecio = async (categoria, servicio, precio) => {
    const clave = claveTarifa(cliente, categoria, servicio);
    const anterior = tarifas[clave] ?? null;
    setTarifas(prev => ({ ...prev, [clave]: precio }));
    const { error } = await supabase.from('clientes_tarifas').upsert(
      { cliente, categoria_vehiculo: categoria, servicio, precio_neto: precio, fecha_actualizacion: new Date().toISOString() },
      { onConflict: 'cliente,categoria_vehiculo,servicio' }
    );
    if (error) {
      setTarifas(prev => ({ ...prev, [clave]: anterior }));
      showToast('Error al guardar precio: ' + error.message, 'error');
      return;
    }
    showToast(`${cliente} · ${categoria}: ${precio == null ? 'precio eliminado' : formatCLP(precio) + ' guardado'}`);
  };

  const duplicar = async (origen, filas) => {
    const ahora = new Date().toISOString();
    const { error } = await supabase.from('clientes_tarifas').upsert(
      filas.map(f => ({ ...f, fecha_actualizacion: ahora })),
      { onConflict: 'cliente,categoria_vehiculo,servicio' }
    );
    if (error) {
      showToast('Error al duplicar: ' + error.message, 'error');
      return;
    }
    setTarifas(prev => {
      const nuevo = { ...prev };
      filas.forEach(f => { nuevo[claveTarifa(f.cliente, f.categoria_vehiculo, f.servicio)] = f.precio_neto; });
      return nuevo;
    });
    setMostrarDuplicar(false);
    showToast(`Copiados ${filas.length} precios desde ${origen}`);
  };

  const onClienteGuardado = (nombre, esNuevo, nombreAnterior) => {
    // Si se renombró, las tarifas en caché pasan al nombre nuevo
    if (nombreAnterior && nombreAnterior !== nombre) {
      setTarifas(prev => {
        const nuevo = {};
        Object.entries(prev).forEach(([k, v]) => {
          const [c, ...resto] = k.split('|');
          nuevo[c === nombreAnterior ? [nombre, ...resto].join('|') : k] = v;
        });
        return nuevo;
      });
    }
    setClienteForm(null);
    setCliente(nombre);
    showToast(esNuevo ? 'Cliente creado' : 'Cliente actualizado');
  };

  const { cambiarActivo, eliminar, modalConfirmacion } = useAccionesCliente({
    showToast,
    onEliminado: (nombre) => setTarifas(prev => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(nombre + '|'))))
  });

  const exportar = () => {
    const clientes = lista.map(e => e.nombre);
    const filas = [['Categoría', 'Servicio', ...clientes]];
    CATEGORIAS_TARIFARIO.forEach(cat => SERVICIOS_CATALOGO.forEach(s => {
      filas.push([cat, s.nombre, ...clientes.map(c => tarifas[claveTarifa(c, cat, s.nombre)] ?? '')]);
    }));
    descargarCSV(filas, `Luandi_Tarifario_${new Date().toISOString().split('T')[0]}.csv`);
    showToast('Tarifario exportado');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
      {mostrarDuplicar && <DuplicarTarifasModal destino={cliente} tarifas={tarifas} onDuplicar={duplicar} onClose={() => setMostrarDuplicar(false)} />}
      {clienteForm && <ClienteFormModal empresa={clienteForm.empresa} onGuardado={onClienteGuardado} onClose={() => setClienteForm(null)} />}
      {modalConfirmacion}

      <aside className="bg-white rounded-xl border border-slate-200 p-3 h-fit">
        <button onClick={() => setClienteForm({ empresa: null })} className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 mb-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium cursor-pointer">
          <UserPlus size={16} /> Agregar cliente nuevo
        </button>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-2 mb-2">Clientes ({lista.length})</p>

        {cargandoEmpresas ? (
          <div className="flex items-center gap-2 px-2 py-4 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Cargando clientes...</div>
        ) : errorEmpresas ? (
          <div className="px-2 py-3 text-sm text-red-700">
            <p className="mb-2">No se pudieron cargar los clientes.</p>
            <button onClick={reintentar} className="btn-secondary">Reintentar</button>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {lista.map(e => (
              <ItemCliente
                key={e.id}
                empresa={e}
                seleccionado={e.nombre === cliente}
                onSeleccionar={() => setCliente(e.nombre)}
                onEditar={() => setClienteForm({ empresa: e })}
                onCambiarActivo={(activo) => cambiarActivo(e, activo)}
                onEliminar={() => eliminar(e)}
              />
            ))}
          </div>
        )}

        <button onClick={() => setMostrarDuplicar(true)} disabled={!cliente} className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
          <Copy size={16} /> Duplicar de otro cliente
        </button>

        <label className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between gap-2 px-1 cursor-pointer">
          <span className="text-sm text-slate-600">Mostrar desactivados{desactivadas ? ` (${desactivadas})` : ''}</span>
          <input type="checkbox" className="sr-only peer" checked={mostrarDesactivados} onChange={e => setMostrarDesactivados(e.target.checked)} />
          <span className="relative w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-blue-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
        </label>
      </aside>

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden min-w-0">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className={`font-bold flex items-center gap-2 flex-wrap ${empresaSel && !empresaSel.activo ? 'text-slate-400' : 'text-slate-900'}`}>
              {cliente || 'Sin clientes'}
              {empresaSel && !empresaSel.activo && <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">Desactivado</span>}
              {empresaSel && empresaSel.activo && empresaSel.visible_en_nuevo_ingreso === false && <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Oculto en Nuevo Ingreso</span>}
            </h3>
            <p className="text-xs text-slate-500">
              {empresaSel?.rut ? `RUT ${empresaSel.rut} · ` : ''}Precios netos (sin IVA). Se guardan al salir de la celda.
            </p>
          </div>
          <button onClick={exportar} className="btn-secondary inline-flex items-center gap-2 cursor-pointer">
            <Download size={16} /> Exportar tarifario
          </button>
        </div>
        {cliente ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="text-left font-semibold px-4 py-2 min-w-[220px]">Servicio</th>
                  {CATEGORIAS_TARIFARIO.map(cat => <th key={cat} className="text-right font-semibold px-2 py-2 min-w-[110px]">{cat}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SERVICIOS_CATALOGO.map(s => (
                  <tr key={s.nombre} className="hover:bg-slate-50">
                    <td className="px-4 py-1.5 text-slate-800">{s.nombre}</td>
                    {CATEGORIAS_TARIFARIO.map(cat => (
                      <td key={cat} className="px-2 py-1.5">
                        <PrecioCelda
                          key={claveTarifa(cliente, cat, s.nombre)}
                          valor={tarifas[claveTarifa(cliente, cat, s.nombre)] ?? null}
                          onGuardar={(precio) => guardarPrecio(cat, s.nombre, precio)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-4 py-10 text-center text-sm text-slate-500">No hay clientes para mostrar.</p>
        )}
      </section>
    </div>
  );
}

// Desactivar / reactivar / eliminar un cliente, con confirmación (Tarifario y Gestión de clientes)
function useAccionesCliente({ showToast, onEliminado }) {
  const { recargar } = useEmpresas();
  const [confirmacion, setConfirmacion] = useState(null);

  const cambiarActivo = (empresa, activo) => {
    setConfirmacion({
      title: activo ? '¿Reactivar cliente?' : '¿Desactivar cliente?',
      message: activo
        ? `${empresa.nombre} volverá a aparecer en Nuevo Ingreso, en el filtro del Historial y en el Tarifario.`
        : `${empresa.nombre} dejará de aparecer en Nuevo Ingreso y en el filtro del Historial.\n\nSus ingresos y precios NO se eliminan. Puede reactivarlo cuando quiera (toggle "Mostrar desactivados").`,
      confirmText: activo ? 'Reactivar' : 'Desactivar',
      confirmColor: activo ? 'blue' : 'amber',
      onCancel: () => setConfirmacion(null),
      onConfirm: async () => {
        setConfirmacion(null);
        const { error } = await supabase.from('empresas').update({ activo, updated_at: new Date().toISOString() }).eq('id', empresa.id);
        if (error) { showToast('Error: ' + error.message, 'error'); return; }
        await recargar();
        showToast(activo ? `${empresa.nombre} reactivado` : `${empresa.nombre} desactivado`, activo ? 'success' : 'info');
      }
    });
  };

  const eliminar = async (empresa) => {
    const { count: nPrecios } = await supabase.from('clientes_tarifas').select('id', { count: 'exact', head: true })
      .eq('cliente', empresa.nombre).not('precio_neto', 'is', null);
    setConfirmacion({
      title: '¿Eliminar cliente definitivamente?',
      message: `Se eliminará ${empresa.nombre}${nPrecios ? ` y sus ${nPrecios} precios del tarifario` : ''}.\n\nNo tiene ingresos asociados. Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      confirmColor: 'red',
      onCancel: () => setConfirmacion(null),
      onConfirm: async () => {
        setConfirmacion(null);
        try {
          // Se vuelve a verificar justo antes de borrar: nunca se elimina un cliente con ingresos
          const n = await contarIngresosEmpresa(empresa.nombre);
          if (n > 0) { showToast(`No se puede eliminar: ${empresa.nombre} tiene ${n} ingreso(s)`, 'error'); return; }
          const { error: errT } = await supabase.from('clientes_tarifas').delete().eq('cliente', empresa.nombre);
          if (errT) throw errT;
          const { error: errE } = await supabase.from('empresas').delete().eq('id', empresa.id);
          if (errE) throw errE;
          onEliminado?.(empresa.nombre);
          await recargar();
          showToast(`${empresa.nombre} eliminado`, 'info');
        } catch (e) {
          showToast('Error al eliminar: ' + e.message, 'error');
        }
      }
    });
  };

  return { cambiarActivo, eliminar, modalConfirmacion: confirmacion && <ConfirmModal {...confirmacion} /> };
}

// Gestión de clientes desde Nuevo Ingreso (requiere sesión admin): crear, editar, desactivar, eliminar
function GestionClientesModal({ onClose, onClienteGuardado, showToast }) {
  const { empresas, activas } = useEmpresas();
  const [busqueda, setBusqueda] = useState('');
  const [mostrarDesactivados, setMostrarDesactivados] = useState(false);
  const [clienteForm, setClienteForm] = useState(null); // null | { empresa: null (nuevo) | objeto (editar) }
  const { cambiarActivo, eliminar, modalConfirmacion } = useAccionesCliente({ showToast });

  const q = sinTildes(busqueda);
  const lista = (mostrarDesactivados ? empresas : activas).filter(e => !q || sinTildes(e.nombre).includes(q));
  const desactivadas = empresas.length - activas.length;

  const guardado = (nombre, esNuevo, nombreAnterior) => {
    setClienteForm(null);
    showToast(esNuevo ? `Cliente ${nombre} creado` : `Cliente ${nombre} actualizado`);
    onClienteGuardado?.(nombre, esNuevo, nombreAnterior);
  };

  // Los modales hijos van fuera del fondo oscuro: si no, un click en su fondo cerraría también este
  return (
    <>
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2"><Building2 size={20} className="text-blue-700" /> Gestionar clientes</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer" title="Cerrar"><X size={18} /></button>
        </div>

        <button onClick={() => setClienteForm({ empresa: null })} className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 mb-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium cursor-pointer">
          <UserPlus size={16} /> Agregar cliente nuevo
        </button>

        <div className="relative mb-2">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" className="input pl-9" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar cliente..." />
        </div>

        <div className="flex-1 min-h-[120px] overflow-y-auto flex flex-col gap-0.5">
          {lista.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">No hay clientes que coincidan.</p>}
          {lista.map(e => (
            <ItemCliente
              key={e.id}
              empresa={e}
              seleccionado={false}
              onSeleccionar={() => setClienteForm({ empresa: e })}
              onEditar={() => setClienteForm({ empresa: e })}
              onCambiarActivo={(activo) => cambiarActivo(e, activo)}
              onEliminar={() => eliminar(e)}
            />
          ))}
        </div>

        <label className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between gap-2 px-1 cursor-pointer">
          <span className="text-sm text-slate-600">Mostrar desactivados{desactivadas ? ` (${desactivadas})` : ''}</span>
          <input type="checkbox" className="sr-only peer" checked={mostrarDesactivados} onChange={e => setMostrarDesactivados(e.target.checked)} />
          <span className="relative w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-blue-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4" />
        </label>
      </div>
    </div>
    {clienteForm && <ClienteFormModal empresa={clienteForm.empresa} onGuardado={guardado} onClose={() => setClienteForm(null)} />}
    {modalConfirmacion}
    </>
  );
}

// Cliente del sidebar con menú ⋮ (editar / desactivar / reactivar / eliminar)
function ItemCliente({ empresa, seleccionado, onSeleccionar, onEditar, onCambiarActivo, onEliminar }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [conteo, setConteo] = useState(null); // null = verificando, -1 = error
  const ref = useRef(null);

  useEffect(() => {
    if (!menuAbierto) return;
    const cerrarFuera = (e) => { if (ref.current && !ref.current.contains(e.target)) setMenuAbierto(false); };
    document.addEventListener('mousedown', cerrarFuera);
    document.addEventListener('touchstart', cerrarFuera);
    return () => {
      document.removeEventListener('mousedown', cerrarFuera);
      document.removeEventListener('touchstart', cerrarFuera);
    };
  }, [menuAbierto]);

  // "Eliminar definitivamente" solo se ofrece si el cliente tiene 0 ingresos
  useEffect(() => {
    if (!menuAbierto) return;
    let vigente = true;
    setConteo(null);
    contarIngresosEmpresa(empresa.nombre).then(n => { if (vigente) setConteo(n); }).catch(() => { if (vigente) setConteo(-1); });
    return () => { vigente = false; };
  }, [menuAbierto, empresa.nombre]);

  const accion = (fn) => () => { setMenuAbierto(false); fn(); };

  const estiloNombre = seleccionado
    ? (empresa.activo ? 'bg-blue-700 text-white font-semibold' : 'bg-slate-400 text-white font-semibold')
    : (empresa.activo ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-400 hover:bg-slate-50');

  return (
    <div ref={ref} className="relative">
      <button onClick={onSeleccionar} className={`w-full text-left pl-3 pr-9 py-2 rounded-lg text-sm cursor-pointer ${estiloNombre}`}>
        <span className="block truncate">{empresa.nombre}</span>
        {!empresa.activo && <span className="block text-[10px] uppercase tracking-wide">Desactivado</span>}
        {empresa.activo && empresa.visible_en_nuevo_ingreso === false && (
          <span className={`flex items-center gap-1 text-[10px] uppercase tracking-wide ${seleccionado ? 'text-blue-100' : 'text-amber-700'}`}><EyeOff size={10} /> Oculto en Nuevo Ingreso</span>
        )}
      </button>
      <button
        onClick={() => setMenuAbierto(m => !m)}
        title="Opciones"
        className={`absolute right-1 top-1.5 p-1.5 rounded-md cursor-pointer ${seleccionado ? 'text-white hover:bg-white/20' : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'}`}
      >
        <MoreVertical size={16} />
      </button>
      {menuAbierto && (
        <div className="absolute right-0 top-full z-30 mt-1 w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-sm">
          <button onClick={accion(onEditar)} className="w-full flex items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 cursor-pointer"><Edit2 size={14} /> Editar datos</button>
          {empresa.activo ? (
            <button onClick={accion(() => onCambiarActivo(false))} className="w-full flex items-center gap-2 px-3 py-2 text-left text-amber-700 hover:bg-amber-50 cursor-pointer"><EyeOff size={14} /> Desactivar cliente</button>
          ) : (
            <button onClick={accion(() => onCambiarActivo(true))} className="w-full flex items-center gap-2 px-3 py-2 text-left text-green-700 hover:bg-green-50 cursor-pointer"><RotateCcw size={14} /> Reactivar cliente</button>
          )}
          <div className="border-t border-slate-100 my-1" />
          {conteo === null ? (
            <p className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400"><Loader2 size={12} className="animate-spin" /> Verificando ingresos...</p>
          ) : conteo === 0 ? (
            <button onClick={accion(onEliminar)} className="w-full flex items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 size={14} /> Eliminar definitivamente</button>
          ) : conteo > 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">{conteo} {conteo === 1 ? 'ingreso asociado' : 'ingresos asociados'} · no se puede eliminar</p>
          ) : (
            <p className="px-3 py-2 text-xs text-red-500">No se pudieron verificar los ingresos</p>
          )}
        </div>
      )}
    </div>
  );
}

// Crear (empresa = null) o editar un cliente
// `resaltar`: campos de facturación faltantes que se marcan en amarillo (viene del aviso de datos incompletos)
function ClienteFormModal({ empresa, onGuardado, onClose, resaltar = [] }) {
  const { empresas, recargar } = useEmpresas();
  const esNuevo = !empresa;
  const [form, setForm] = useState(() => ({
    nombre: empresa?.nombre || '',
    rut: empresa?.rut || '',
    contacto_nombre: empresa?.contacto_nombre || '',
    contacto_email: empresa?.contacto_email || '',
    contacto_telefono: empresa?.contacto_telefono || '',
    direccion: empresa?.direccion || '',
    giro: empresa?.giro || '',
    comuna: empresa?.comuna || '',
    // Los clientes nuevos parten con los defaults de la BD; los existentes muestran lo que tengan
    ciudad: esNuevo ? 'Santiago' : (empresa.ciudad || ''),
    condicion_venta: esNuevo ? 'CRÉDITO' : (empresa.condicion_venta || ''),
    email_facturacion: empresa?.email_facturacion || '',
    visible_en_nuevo_ingreso: empresa ? empresa.visible_en_nuevo_ingreso !== false : true
  }));
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  // El nombre solo se puede cambiar si el cliente tiene 0 ingresos (si no, sus ingresos dejarían de calzar)
  const [conteoIngresos, setConteoIngresos] = useState(esNuevo ? 0 : null); // null = verificando, -1 = error

  useEffect(() => {
    if (esNuevo) return;
    let vigente = true;
    contarIngresosEmpresa(empresa.nombre).then(n => { if (vigente) setConteoIngresos(n); }).catch(() => { if (vigente) setConteoIngresos(-1); });
    return () => { vigente = false; };
  }, []);

  const nombreBloqueado = !esNuevo && conteoIngresos !== 0;

  const set = (campo, valor) => {
    setForm(f => ({ ...f, [campo]: valor }));
    setErrores(e => ({ ...e, [campo]: '' }));
  };

  const validar = () => {
    const e = {};
    if (!nombreBloqueado) {
      const nombre = normalizarNombreCliente(form.nombre);
      const duplicado = empresas.find(x => x.id !== empresa?.id && sinTildes(x.nombre) === sinTildes(nombre));
      if (!nombre) e.nombre = 'El nombre es obligatorio.';
      else if (duplicado) e.nombre = `Ya existe un cliente con ese nombre: ${duplicado.nombre}`;
    }
    if (form.rut.trim()) {
      const errorRut = validarRut(form.rut);
      if (errorRut) e.rut = errorRut;
    }
    if (form.contacto_email.trim() && !EMAIL_REGEX.test(form.contacto_email.trim())) e.contacto_email = 'Formato de email inválido (ej: nombre@empresa.cl).';
    if (form.email_facturacion.trim() && !EMAIL_REGEX.test(form.email_facturacion.trim())) e.email_facturacion = 'Formato de email inválido (ej: facturas@empresa.cl).';
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const guardar = async (ev) => {
    ev.preventDefault();
    if (guardando || !validar()) return;
    setGuardando(true);
    setErrorGeneral('');
    const nombreFinal = nombreBloqueado ? empresa.nombre : normalizarNombreCliente(form.nombre);
    const datos = {
      rut: form.rut.trim() ? formatearRut(form.rut) : null,
      contacto_nombre: form.contacto_nombre.trim() || null,
      contacto_email: form.contacto_email.trim().toLowerCase() || null,
      contacto_telefono: form.contacto_telefono.trim() || null,
      direccion: form.direccion.trim() || null,
      giro: form.giro.trim() || null,
      comuna: form.comuna.trim() || null,
      ciudad: form.ciudad.trim() || null,
      condicion_venta: form.condicion_venta || null,
      email_facturacion: form.email_facturacion.trim().toLowerCase() || null,
      visible_en_nuevo_ingreso: form.visible_en_nuevo_ingreso
    };
    try {
      if (esNuevo) {
        const { error } = await supabase.from('empresas').insert({ nombre: nombreFinal, ...datos });
        if (error) throw error;
      } else {
        const renombrado = nombreFinal !== empresa.nombre;
        if (renombrado) {
          // Se vuelve a verificar justo antes de renombrar
          const n = await contarIngresosEmpresa(empresa.nombre);
          if (n > 0) {
            setConteoIngresos(n);
            throw new Error(`este cliente ya tiene ${n} ingreso(s), el nombre no se puede cambiar.`);
          }
        }
        const { error } = await supabase.from('empresas')
          .update({ ...datos, ...(renombrado ? { nombre: nombreFinal } : {}), updated_at: new Date().toISOString() })
          .eq('id', empresa.id);
        if (error) throw error;
        if (renombrado) {
          const { error: errorTarifas } = await supabase.from('clientes_tarifas').update({ cliente: nombreFinal }).eq('cliente', empresa.nombre);
          if (errorTarifas) throw errorTarifas;
        }
      }
      await recargar();
      onGuardado(nombreFinal, esNuevo, empresa?.nombre);
    } catch (err) {
      setErrorGeneral(err.code === '23505' ? 'Ya existe un cliente con ese nombre.' : 'No se pudo guardar: ' + err.message);
    } finally {
      setGuardando(false);
    }
  };

  // Rojo si hay error; amarillo si viene del aviso de datos incompletos y sigue vacío
  const claseInput = (campo) => {
    if (errores[campo]) return 'input border-red-400 focus:ring-red-500';
    if (resaltar.includes(campo) && !String(form[campo] || '').trim()) return 'input bg-yellow-50 border-yellow-400';
    return 'input';
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={guardar} className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
          {esNuevo ? <><UserPlus size={20} className="text-blue-700" /> Agregar cliente nuevo</> : <><Edit2 size={20} className="text-blue-700" /> Editar cliente</>}
        </h3>

        {resaltar.length > 0 && (
          <div className="mb-4 rounded-lg border border-yellow-300 bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
            Completa los campos marcados en amarillo para poder generar EDP de este cliente.
          </div>
        )}

        <div className="space-y-3">
          <Field label="Nombre *">
            <input
              type="text"
              className={`${claseInput('nombre')} ${nombreBloqueado ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
              value={form.nombre}
              disabled={nombreBloqueado}
              autoFocus={esNuevo}
              placeholder="Ej: MINERA ESCONDIDA"
              onChange={e => set('nombre', e.target.value.toUpperCase())}
            />
            {errores.nombre && <p className="text-xs text-red-600 mt-1">{errores.nombre}</p>}
            {!esNuevo && conteoIngresos === null && <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Verificando ingresos asociados...</p>}
            {!esNuevo && conteoIngresos > 0 && <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Lock size={12} /> Tiene {conteoIngresos} {conteoIngresos === 1 ? 'ingreso' : 'ingresos'}: el nombre no se puede cambiar.</p>}
            {!esNuevo && conteoIngresos === -1 && <p className="text-xs text-red-600 mt-1">No se pudieron verificar los ingresos; el nombre queda bloqueado.</p>}
          </Field>

          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide pt-3 border-t border-slate-100">Datos de contacto</p>

          <Field label="Contacto nombre">
            <input type="text" className="input" value={form.contacto_nombre} onChange={e => set('contacto_nombre', e.target.value)} />
          </Field>

          <Field label="Contacto email">
            <input type="email" className={claseInput('contacto_email')} value={form.contacto_email} placeholder="nombre@empresa.cl" onChange={e => set('contacto_email', e.target.value)} />
            {errores.contacto_email && <p className="text-xs text-red-600 mt-1">{errores.contacto_email}</p>}
          </Field>

          <Field label="Contacto teléfono">
            <input type="tel" className="input" value={form.contacto_telefono} placeholder="+56 9 1234 5678" onChange={e => set('contacto_telefono', e.target.value)} />
          </Field>

          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide pt-3 border-t border-slate-100">Datos de facturación</p>

          <Field label="RUT">
            <input
              type="text"
              className={claseInput('rut')}
              value={form.rut}
              placeholder="77.123.456-9"
              onChange={e => set('rut', e.target.value)}
              onBlur={() => { if (form.rut.trim() && !validarRut(form.rut)) set('rut', formatearRut(form.rut)); }}
            />
            {errores.rut && <p className="text-xs text-red-600 mt-1">{errores.rut}</p>}
          </Field>

          <Field label="Dirección">
            <input type="text" className={claseInput('direccion')} value={form.direccion} placeholder="Av. Ejemplo 1234, oficina 56" onChange={e => set('direccion', e.target.value)} />
          </Field>

          <Field label="Giro">
            <input type="text" className={claseInput('giro')} value={form.giro} placeholder="Ej: Servicios de ingeniería" onChange={e => set('giro', e.target.value)} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Comuna">
              <input type="text" className={claseInput('comuna')} value={form.comuna} placeholder="Ej: Las Condes" onChange={e => set('comuna', e.target.value)} />
            </Field>
            <Field label="Ciudad">
              <input type="text" className="input" value={form.ciudad} placeholder="Ej: Santiago" onChange={e => set('ciudad', e.target.value)} />
            </Field>
          </div>

          <Field label="Condición de venta">
            <select className="input" value={form.condicion_venta} onChange={e => set('condicion_venta', e.target.value)}>
              <option value="">— Sin definir —</option>
              {CONDICIONES_VENTA.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>

          <Field label="Email de facturación">
            <input type="email" className={claseInput('email_facturacion')} value={form.email_facturacion} placeholder="facturas@empresa.cl" onChange={e => set('email_facturacion', e.target.value)} />
            {errores.email_facturacion && <p className="text-xs text-red-600 mt-1">{errores.email_facturacion}</p>}
          </Field>

          <label className="flex items-start gap-2.5 pt-3 border-t border-slate-100 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 mt-0.5 rounded text-blue-600" checked={form.visible_en_nuevo_ingreso} onChange={e => set('visible_en_nuevo_ingreso', e.target.checked)} />
            <span className="text-sm text-slate-700">
              Visible en Nuevo Ingreso
              <span className="block text-xs text-slate-500">Si se desmarca, solo aparece en Historial y Tarifario.</span>
            </span>
          </label>
        </div>

        {errorGeneral && <p className="text-sm text-red-600 mt-4">{errorGeneral}</p>}

        <div className="flex gap-2 mt-5">
          <button type="button" onClick={onClose} className="flex-1 btn-secondary justify-center">Cancelar</button>
          <button type="submit" disabled={guardando || (!esNuevo && conteoIngresos === null)} className="flex-1 btn-primary justify-center disabled:opacity-50 disabled:cursor-not-allowed">
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Guardar
          </button>
        </div>
      </form>
    </div>
  );
}

function PrecioCelda({ valor, onGuardar }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');

  const mostrar = editando ? texto : (valor == null ? '' : formatCLP(valor));

  return (
    <input
      type="text"
      inputMode="numeric"
      placeholder="—"
      value={mostrar}
      onFocus={(e) => { setEditando(true); setTexto(valor == null ? '' : String(valor)); setTimeout(() => e.target.select(), 0); }}
      onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={() => {
        setEditando(false);
        const nuevo = texto === '' ? null : parseInt(texto, 10);
        if (nuevo !== valor) onGuardar(nuevo);
      }}
      className={`w-full text-right px-2 py-1.5 rounded-md border text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500 ${valor == null ? 'border-dashed border-slate-300 bg-slate-50' : 'border-slate-200 bg-white'}`}
    />
  );
}

const esServicioComtecsa = (servicio) => servicio.includes('(Comtecsa)');

// Fusión: solo rellena celdas VACÍAS del destino con los precios del origen.
// Nunca sobrescribe un precio que el destino ya tenga (protege el trabajo manual).
function calcularFilasDuplicado(tarifas, origen, destino, incluirComtecsa) {
  const filas = [];
  CATEGORIAS_TARIFARIO.forEach(cat => SERVICIOS_CATALOGO.forEach(s => {
    if (!incluirComtecsa && esServicioComtecsa(s.nombre)) return;
    const precioOrigen = tarifas[claveTarifa(origen, cat, s.nombre)];
    if (precioOrigen == null) return;
    if (tarifas[claveTarifa(destino, cat, s.nombre)] != null) return;
    filas.push({ cliente: destino, categoria_vehiculo: cat, servicio: s.nombre, precio_neto: precioOrigen });
  }));
  return filas;
}

function DuplicarTarifasModal({ destino, tarifas, onDuplicar, onClose }) {
  const origenes = useMemo(() => {
    const conPrecio = new Set();
    Object.entries(tarifas).forEach(([k, v]) => { if (v != null) conPrecio.add(k.split('|')[0]); });
    return [...conPrecio].filter(c => c !== destino).sort((a, b) => a.localeCompare(b, 'es'));
  }, [tarifas, destino]);

  const [origen, setOrigen] = useState(origenes[0] || '');
  const [incluirComtecsa, setIncluirComtecsa] = useState(false);
  const [copiando, setCopiando] = useState(false);

  const filas = useMemo(
    () => (origen ? calcularFilasDuplicado(tarifas, origen, destino, incluirComtecsa) : []),
    [tarifas, origen, destino, incluirComtecsa]
  );

  const confirmar = async () => {
    if (!filas.length || copiando) return;
    setCopiando(true);
    await onDuplicar(origen, filas);
    setCopiando(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-slate-900 text-lg mb-1 flex items-center gap-2"><Copy size={20} className="text-blue-700" /> Duplicar precios</h3>
        <p className="text-sm text-slate-600 mb-4">Destino: <span className="font-semibold text-slate-900">{destino}</span></p>

        {origenes.length === 0 ? (
          <p className="text-sm text-slate-600">No hay otros clientes con precios cargados para copiar.</p>
        ) : (
          <>
            <Field label="Copiar precios desde">
              <select className="input" value={origen} onChange={e => setOrigen(e.target.value)}>
                {origenes.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>

            <div className="mt-3 flex gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
              <Info size={16} className="flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                {!incluirComtecsa && <p>Se copiarán todos los precios EXCEPTO los servicios específicos de Comtecsa (Lavado Full Diurno/Nocturno Comtecsa).</p>}
                <p>Solo se rellenan las celdas vacías de {destino}. Los precios que ya tiene no se modifican.</p>
              </div>
            </div>

            <label className="mt-3 flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 rounded text-blue-600" checked={incluirComtecsa} onChange={e => setIncluirComtecsa(e.target.checked)} />
              <span className="text-sm text-slate-700">Copiar también servicios específicos Comtecsa</span>
            </label>

            <p className={`mt-4 text-sm font-medium ${filas.length ? 'text-slate-800' : 'text-amber-700'}`}>
              {filas.length
                ? `Se copiarán ${filas.length} ${filas.length === 1 ? 'precio' : 'precios'}.`
                : `${destino} ya tiene precio en todas las celdas que ${origen} tiene cargadas. No hay nada que copiar.`}
            </p>
          </>
        )}

        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 btn-secondary justify-center">Cancelar</button>
          <button onClick={confirmar} disabled={!filas.length || copiando} className="flex-1 btn-primary justify-center disabled:opacity-50 disabled:cursor-not-allowed">
            {copiando ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />} Duplicar
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectorPeriodo({ periodos, periodoActual, onSelect, onClose }) {
  const porAnio = {};
  periodos.forEach(p => {
    const anio = p.key.split('-')[0];
    if (!porAnio[anio]) porAnio[anio] = [];
    porAnio[anio].push(p);
  });
  const anios = Object.keys(porAnio).sort((a, b) => b.localeCompare(a));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Seleccionar período</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto p-3">
          {periodos.length === 0 ? (
            <p className="text-center text-slate-500 py-8 text-sm">No hay registros aún</p>
          ) : (
            anios.map(anio => (
              <div key={anio} className="mb-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider px-3 py-2">Año {anio}</p>
                <div className="space-y-1">
                  {porAnio[anio].map(p => (
                    <button key={p.key} onClick={() => onSelect(p.key)} className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition-colors ${p.key === periodoActual ? 'bg-blue-50 text-blue-900 border border-blue-200' : 'hover:bg-slate-50 border border-transparent'}`}>
                      <span className="font-medium text-sm">{p.label}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${p.key === periodoActual ? 'bg-blue-200 text-blue-800' : 'bg-slate-100 text-slate-600'}`}>
                        {p.count} {p.count === 1 ? 'ingreso' : 'ingresos'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function HomeView({ ingresos, ingresosDelPeriodo, periodoLabel, onNuevo, onHistorial, onExportar, onModuloEDP }) {
  const enProceso = ingresos.filter(i => i.estado === 'en_proceso').length;
  const entregados = ingresos.filter(i => i.estado === 'entregado').length;
  const hoy = ingresos.filter(i => new Date(i.fecha_creacion).toDateString() === new Date().toDateString()).length;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg">
        <h2 className="text-2xl sm:text-3xl font-bold mb-2">Sistema de Control Operativo</h2>
        <p className="text-blue-100 text-sm sm:text-base">Gestione ingresos, servicios y entregas de vehículos en tiempo real.</p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="En proceso" value={enProceso} color="amber" icon={<Clock size={20} />} />
        <StatCard label="Entregados" value={entregados} color="green" icon={<CheckCircle2 size={20} />} />
        <StatCard label="Hoy" value={hoy} color="blue" icon={<Calendar size={20} />} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ActionCard onClick={onNuevo} icon={<Plus size={28} />} title="Nuevo Ingreso" description="Registrar un nuevo vehículo ingresando al taller" primary />
        <ActionCard onClick={onHistorial} icon={<ClipboardList size={28} />} title="Historial" description={`${ingresosDelPeriodo.length} ingresos en ${periodoLabel}`} />
        <ActionCard onClick={onExportar} icon={<Download size={28} />} title="Exportar Todo" description="Descargar consolidado completo de todos los registros" />
        <ActionCard onClick={onModuloEDP} icon={<Receipt size={28} />} title="Módulo EDP" description="Estados de pago y tarifario por cliente (acceso admin)" />
      </div>

      {ingresos.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
            <h3 className="font-semibold text-slate-900 text-sm">Últimos ingresos</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {ingresos.slice(0, 5).map(i => (
              <div key={i.id} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-blue-50 text-blue-700 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0">#{i.n_control}</div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{i.nombre_empresa || 'Sin empresa'}</p>
                    <p className="text-xs text-slate-500 truncate">{formatPatente(i.patente)} · {i.marca} {i.modelo}</p>
                  </div>
                </div>
                <EstadoBadge estado={i.estado} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color, icon }) {
  const colors = { amber: 'bg-amber-50 text-amber-700', green: 'bg-green-50 text-green-700', blue: 'bg-blue-50 text-blue-700' };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4">
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg ${colors[color]} flex items-center justify-center mb-2`}>{icon}</div>
      <p className="text-xl sm:text-3xl font-bold text-slate-900">{value}</p>
      <p className="text-xs sm:text-sm text-slate-500">{label}</p>
    </div>
  );
}

function ActionCard({ onClick, icon, title, description, primary }) {
  return (
    <button onClick={onClick} className={`text-left p-5 rounded-xl border transition-all hover:shadow-md hover:-translate-y-0.5 ${primary ? 'bg-gradient-to-br from-blue-600 to-blue-800 text-white border-blue-700' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center mb-3 ${primary ? 'bg-white/20' : 'bg-blue-50 text-blue-700'}`}>{icon}</div>
      <h3 className={`font-bold mb-1 ${primary ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
      <p className={`text-xs sm:text-sm ${primary ? 'text-blue-100' : 'text-slate-500'}`}>{description}</p>
    </button>
  );
}

function EstadoBadge({ estado }) {
  if (estado === 'entregado') {
    return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"><CheckCircle2 size={12} /> Entregado</span>;
  }
  return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700"><Clock size={12} /> En proceso</span>;
}

function FormularioIngreso({ ingreso, onGuardar, onCancelar, saving, showAlert, showToast }) {
  const { paraNuevoIngreso, loading: cargandoEmpresas, error: errorEmpresas, reintentar: reintentarEmpresas } = useEmpresas();
  const opcionesEmpresaIngreso = useMemo(() => paraNuevoIngreso.map(e => e.nombre), [paraNuevoIngreso]);
  const [step, setStep] = useState(1);
  // Gestión de clientes: pide la clave admin, salvo que ya se haya entrado en esta sesión del navegador
  const [gestionClientes, setGestionClientes] = useState(null); // null | 'login' | 'abierta'
  const abrirGestionClientes = () => setGestionClientes(tieneSesionAdmin() ? 'abierta' : 'login');
  const esEntregado = ingreso && ingreso.estado === 'entregado';
  const [data, setData] = useState(ingreso || {
    nombre_empresa: '', patente: '', tipo_vehiculo: '', marca: '', modelo: '', kilometraje: '',
    servicios: [], servicios_otros: '',
    equipamiento: [], equipamiento_otros: '',
    cantidad_adblue_litros: '',
    cantidad_cunas: '', cantidad_piola_cunas: '', cantidad_porta_cunas: '', cantidad_checkpoint: '',
    cantidad_focos_mineros: '', cantidad_mallas_elasticas: '',
    cantidad_cinta_metros: '', cantidad_focos_traseros: '', cantidad_faroles_delanteros: '',
    cliente_entrega_fecha: new Date().toISOString().split('T')[0],
    cliente_entrega_hora: new Date().toTimeString().slice(0, 5),
    cliente_entrega_persona: '', cliente_entrega_firma: '',
    cliente_entrega_sin_firma: false, cliente_entrega_motivo_sin_firma: '',
    firmas_cargadas: true,
    luandi_recibe_fecha: new Date().toISOString().split('T')[0],
    luandi_recibe_hora: new Date().toTimeString().slice(0, 5),
    luandi_recibe_persona: '', observaciones: ''
  });

  const update = (field, value) => setData(prev => ({ ...prev, [field]: value }));

  const updateMarca = (nuevaMarca) => {
    setData(prev => {
      const modeloValido = nuevaMarca && MARCAS_CATALOGO[nuevaMarca]?.includes(prev.modelo);
      return { ...prev, marca: nuevaMarca, modelo: modeloValido ? prev.modelo : '' };
    });
  };

  const toggleServicio = (s) => {
    const item = SERVICIOS_CATALOGO.find(x => x.nombre === s);
    const arr = data.servicios || [];
    const yaEstaba = arr.includes(s);
    update('servicios', yaEstaba ? arr.filter(x => x !== s) : [...arr, s]);
    if (yaEstaba && item && item.campo) {
      update(item.campo, '');
    }
  };

  const toggleEquipamiento = (s) => {
    const item = EQUIPAMIENTO_CATALOGO.find(x => x.nombre === s);
    const arr = data.equipamiento || [];
    const yaEstaba = arr.includes(s);
    update('equipamiento', yaEstaba ? arr.filter(x => x !== s) : [...arr, s]);
    if (yaEstaba && item && item.campo) {
      update(item.campo, '');
    }
  };

  const modelosDisponibles = data.marca && MARCAS_CATALOGO[data.marca] ? MARCAS_CATALOGO[data.marca] : [];

  const puedeAvanzar = () => {
    if (step === 1) return data.nombre_empresa && data.patente && data.tipo_vehiculo && data.marca;
    if (step === 2) return true;
    if (step === 3) return data.cliente_entrega_persona && data.luandi_recibe_persona;
    return true;
  };

  const intentarGuardar = () => {
    // Validar cantidades de servicios
    for (const serv of SERVICIOS_CATALOGO) {
      if (serv.requiereCantidad && (data.servicios || []).includes(serv.nombre)) {
        const cantidad = data[serv.campo];
        if (!cantidad || Number(cantidad) <= 0) {
          showAlert(
            `Falta la cantidad de ${serv.nombre}`,
            `Marcó "${serv.nombre}" pero no indicó la cantidad de ${serv.unidad}.\n\nIndique la cantidad en el paso 2 (Servicios) o desmarque el servicio.`
          );
          setStep(2);
          return;
        }
      }
    }

    // Validar cantidades de equipamiento
    for (const equipo of EQUIPAMIENTO_CATALOGO) {
      if (equipo.requiereCantidad && (data.equipamiento || []).includes(equipo.nombre)) {
        const cantidad = data[equipo.campo];
        if (!cantidad || Number(cantidad) <= 0) {
          showAlert(
            `Falta la cantidad de ${equipo.nombre}`,
            `Marcó "${equipo.nombre}" pero no indicó la cantidad de ${equipo.unidad}.\n\nIndique la cantidad en el paso 2 (Servicios) o desmarque el equipamiento.`
          );
          setStep(2);
          return;
        }
      }
    }

    if (!ingreso) {
      const tieneFirma = !!data.cliente_entrega_firma;
      const marcoSinFirma = !!data.cliente_entrega_sin_firma;
      const tieneMotivo = !!(data.cliente_entrega_motivo_sin_firma && data.cliente_entrega_motivo_sin_firma.trim());

      if (!tieneFirma && !marcoSinFirma) {
        showAlert('Falta la firma del cliente', 'Por favor solicite la firma del cliente en el paso 3 (Recepción).\n\nSi el cliente no puede firmar en este momento, marque la casilla "El cliente no firmó" e indique el motivo.');
        setStep(3);
        return;
      }
      if (marcoSinFirma && !tieneMotivo) {
        showAlert('Indique el motivo', 'Marcó que el cliente no firmó. Debe indicar el motivo por el cual no se obtuvo la firma de ingreso.');
        setStep(3);
        return;
      }
    }

    onGuardar(data);
  };

  const steps = esEntregado
    ? [{ num: 1, label: 'Vehículo' }, { num: 2, label: 'Servicios' }, { num: 3, label: 'Recepción' }, { num: 4, label: 'Entrega' }, { num: 5, label: 'Observaciones' }]
    : [{ num: 1, label: 'Vehículo' }, { num: 2, label: 'Servicios' }, { num: 3, label: 'Recepción' }, { num: 4, label: 'Observaciones' }];

  const totalSteps = esEntregado ? 5 : 4;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{ingreso ? `Editar ingreso N°${ingreso.n_control}` : `Nuevo Ingreso`}</h2>
          <p className="text-sm text-slate-500">Complete los datos del vehículo y servicios</p>
        </div>
      </div>

      {esEntregado && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={22} />
          <div className="flex-1">
            <p className="font-medium text-amber-900">Editando un ingreso ya entregado</p>
            <p className="text-sm text-amber-800 mt-1">Los datos administrativos se pueden modificar. Las firmas registradas están protegidas.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4">
        <div className="flex items-center justify-between overflow-x-auto">
          {steps.map((s, idx) => (
            <React.Fragment key={s.num}>
              <button onClick={() => setStep(s.num)} className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 flex-shrink-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  step === s.num ? 'bg-blue-600 text-white' :
                  step > s.num ? 'bg-green-600 text-white' :
                  'bg-slate-200 text-slate-600'
                }`}>
                  {step > s.num ? <Check size={14} /> : s.num}
                </div>
                <span className={`text-xs sm:text-sm font-medium ${step === s.num ? 'text-slate-900' : 'text-slate-500'}`}>{s.label}</span>
              </button>
              {idx < steps.length - 1 && <div className={`flex-1 h-0.5 mx-1 sm:mx-2 ${step > s.num ? 'bg-green-600' : 'bg-slate-200'}`} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <SectionTitle icon={<Building2 size={18} />} title="Datos de Ingreso" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <SelectBuscable
                label="Nombre Empresa *"
                valor={data.nombre_empresa}
                opciones={opcionesEmpresaIngreso}
                onChange={(v) => update('nombre_empresa', v)}
                placeholder="Buscar empresa..."
                loading={cargandoEmpresas}
                error={errorEmpresas}
                onReintentar={reintentarEmpresas}
                mensajeSinResultados="¿No ves tu empresa? Agrégala con «Gestionar clientes» (requiere clave admin)."
                avisoFueraDeLista={(v) => `«${v}» no está disponible para nuevos ingresos (desactivada u oculta). Se mantiene el valor actual de este registro.`}
              />
              <button type="button" onClick={abrirGestionClientes} className="inline-flex items-center gap-1.5 mt-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">
                <Lock size={12} /> Gestionar clientes
              </button>
              {gestionClientes === 'login' && (
                <LoginAdminModal onSuccess={() => setGestionClientes('abierta')} onClose={() => setGestionClientes(null)} />
              )}
              {gestionClientes === 'abierta' && (
                <GestionClientesModal
                  showToast={showToast}
                  onClose={() => setGestionClientes(null)}
                  onClienteGuardado={(nombre, esNuevo, nombreAnterior) => {
                    // Un cliente recién creado se deja elegido si el campo estaba vacío; si se renombró el elegido, se sigue
                    setData(prev => {
                      if (esNuevo && !prev.nombre_empresa) return { ...prev, nombre_empresa: nombre };
                      if (nombreAnterior && prev.nombre_empresa === nombreAnterior) return { ...prev, nombre_empresa: nombre };
                      return prev;
                    });
                  }}
                />
              )}
            </div>
            <Field label="N° Patente *">
              <input type="text" value={data.patente} onChange={e => update('patente', limpiarPatente(e.target.value))} className="input" placeholder="Ej: BCDF12 (sin guion)" maxLength={6} />
              {limpiarPatente(data.patente).length === 6 && (
                <p className="text-xs text-blue-600 mt-1">Se mostrará como: <strong>{formatPatente(data.patente)}</strong></p>
              )}
            </Field>
            <Field label="Tipo de Vehículo *">
              <select value={data.tipo_vehiculo} onChange={e => update('tipo_vehiculo', e.target.value)} className="input">
                <option value="">Seleccione...</option>
                {TIPOS_VEHICULO.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <SelectConOtro label="Marca *" valor={data.marca} opciones={MARCAS_LISTA} onChange={updateMarca} placeholder="Marca del vehículo" />
            <SelectConOtro label="Modelo" valor={data.modelo} opciones={modelosDisponibles} onChange={(v) => update('modelo', v)} placeholder={data.marca ? `Modelo de ${data.marca}` : 'Modelo del vehículo'} />
            <Field label="Kilometraje">
              <input type="number" value={data.kilometraje} onChange={e => update('kilometraje', e.target.value)} className="input" placeholder="Ej: 45000" />
            </Field>
          </div>
          {data.marca && modelosDisponibles.length === 0 && !data.modelo && (
            <div className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>La marca <strong>{data.marca}</strong> no tiene modelos predefinidos. Use la opción "Otro" para escribir el modelo manualmente.</span>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Wrench size={18} />} title="Servicios Realizados" />
            <p className="text-xs text-slate-500 mt-2">Algunos servicios requieren indicar la cantidad.</p>
            <div className="grid grid-cols-1 gap-2 mt-3">
              {SERVICIOS_CATALOGO.map(serv => (
                <CheckItemConCantidad
                  key={serv.nombre}
                  item={serv}
                  marcado={(data.servicios || []).includes(serv.nombre)}
                  cantidad={serv.campo ? data[serv.campo] : null}
                  onToggle={() => toggleServicio(serv.nombre)}
                  onChangeCantidad={(v) => update(serv.campo, v)}
                />
              ))}
            </div>
            <div className="mt-3">
              <Field label="Otros servicios">
                <input type="text" value={data.servicios_otros} onChange={e => update('servicios_otros', e.target.value)} className="input" placeholder="Especifique otros servicios realizados" />
              </Field>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Wrench size={18} />} title="Equipamiento (cambio)" />
            <p className="text-xs text-slate-500 mt-2">La mayoría de los equipamientos requiere indicar la cantidad.</p>
            <div className="grid grid-cols-1 gap-2 mt-3">
              {EQUIPAMIENTO_CATALOGO.map(equipo => (
                <CheckItemConCantidad
                  key={equipo.nombre}
                  item={equipo}
                  marcado={(data.equipamiento || []).includes(equipo.nombre)}
                  cantidad={equipo.campo ? data[equipo.campo] : null}
                  onToggle={() => toggleEquipamiento(equipo.nombre)}
                  onChangeCantidad={(v) => update(equipo.campo, v)}
                />
              ))}
            </div>
            <div className="mt-3">
              <Field label="Otro equipamiento">
                <input type="text" value={data.equipamiento_otros} onChange={e => update('equipamiento_otros', e.target.value)} className="input" placeholder="Especifique otro equipamiento cambiado o instalado" />
              </Field>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Building2 size={18} />} title="Cliente entrega el vehículo" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Field label="Fecha">
                <input type="date" value={data.cliente_entrega_fecha} onChange={e => update('cliente_entrega_fecha', e.target.value)} className="input" />
              </Field>
              <Field label="Hora">
                <input type="time" value={data.cliente_entrega_hora} onChange={e => update('cliente_entrega_hora', e.target.value)} className="input" />
              </Field>
              <Field label="Entregado por (cliente) *" className="sm:col-span-2">
                <input type="text" value={data.cliente_entrega_persona} onChange={e => update('cliente_entrega_persona', e.target.value)} className="input" placeholder="Nombre completo de quien entrega" />
              </Field>
              <div className="sm:col-span-2">
                {!data.cliente_entrega_sin_firma ? (
                  <>
                    <SignaturePad label={`Firma del cliente (entrega) ${ingreso ? '' : '*'}`} value={data.cliente_entrega_firma} onChange={(v) => update('cliente_entrega_firma', v)} readOnly={esEntregado && !!data.cliente_entrega_firma} />
                    {!esEntregado && !data.cliente_entrega_firma && (
                      <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <button type="button" onClick={() => { setData(prev => ({ ...prev, cliente_entrega_sin_firma: true, cliente_entrega_firma: '' })); }} className="w-full text-left flex items-start gap-3 cursor-pointer hover:bg-amber-100 -m-1 p-1 rounded transition-colors">
                          <div className="w-5 h-5 border-2 border-amber-600 rounded bg-white flex-shrink-0 mt-0.5"></div>
                          <div className="text-xs text-amber-900 flex-1">
                            <span className="font-medium block">El cliente no firmó en el momento del ingreso</span>
                            <span className="text-amber-700 block mt-0.5">Toque aquí solo si no fue posible obtener la firma. Deberá indicar el motivo.</span>
                          </div>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 bg-amber-50 border border-amber-300 rounded-lg space-y-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-900">Ingreso sin firma del cliente</p>
                        <p className="text-xs text-amber-700 mt-1">Indique el motivo por el cual no se obtuvo la firma de ingreso.</p>
                      </div>
                    </div>
                    <Field label="Motivo *">
                      <textarea value={data.cliente_entrega_motivo_sin_firma} onChange={e => update('cliente_entrega_motivo_sin_firma', e.target.value)} className="input min-h-[80px] resize-y" placeholder="Ej: El chofer dejó el vehículo y se retiró sin esperar el registro." disabled={esEntregado} />
                    </Field>
                    {!esEntregado && (
                      <button type="button" onClick={() => { setData(prev => ({ ...prev, cliente_entrega_sin_firma: false, cliente_entrega_motivo_sin_firma: '' })); }} className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-amber-400 text-amber-800 hover:bg-amber-100 hover:border-amber-500 rounded-md text-xs font-medium cursor-pointer transition-colors">
                        <ChevronLeft size={14} /> Volver a solicitar firma
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Wrench size={18} />} title="Personal Luandi recibe el vehículo" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Field label="Fecha">
                <input type="date" value={data.luandi_recibe_fecha} onChange={e => update('luandi_recibe_fecha', e.target.value)} className="input" />
              </Field>
              <Field label="Hora">
                <input type="time" value={data.luandi_recibe_hora} onChange={e => update('luandi_recibe_hora', e.target.value)} className="input" />
              </Field>
              <div className="sm:col-span-2">
                <SelectConOtro label="Recibido por (Luandi) *" valor={data.luandi_recibe_persona} opciones={PERSONAL_LUANDI_CATALOGO} onChange={(v) => update('luandi_recibe_persona', v)} placeholder="Nombre del personal Luandi" uppercase={false} />
              </div>
            </div>
          </div>
        </div>
      )}

      {esEntregado && step === 4 && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Wrench size={18} />} title="Personal Luandi entrega el vehículo" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Field label="Fecha"><input type="date" value={data.luandi_entrega_fecha} onChange={e => update('luandi_entrega_fecha', e.target.value)} className="input" /></Field>
              <Field label="Hora"><input type="time" value={data.luandi_entrega_hora} onChange={e => update('luandi_entrega_hora', e.target.value)} className="input" /></Field>
              <div className="sm:col-span-2"><SelectConOtro label="Entregado por (Luandi)" valor={data.luandi_entrega_persona} opciones={PERSONAL_LUANDI_CATALOGO} onChange={(v) => update('luandi_entrega_persona', v)} placeholder="Nombre del personal Luandi" uppercase={false} /></div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <SectionTitle icon={<Building2 size={18} />} title="Cliente recibe el vehículo" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Field label="Fecha"><input type="date" value={data.cliente_recibe_fecha} onChange={e => update('cliente_recibe_fecha', e.target.value)} className="input" /></Field>
              <Field label="Hora"><input type="time" value={data.cliente_recibe_hora} onChange={e => update('cliente_recibe_hora', e.target.value)} className="input" /></Field>
              <Field label="Recibido por (cliente)" className="sm:col-span-2"><input type="text" value={data.cliente_recibe_persona} onChange={e => update('cliente_recibe_persona', e.target.value)} className="input" placeholder="Nombre completo de quien retira el vehículo" /></Field>
              <div className="sm:col-span-2">
                <SignaturePad label="Firma del cliente (conformidad de retiro)" value={data.cliente_recibe_firma} onChange={(v) => update('cliente_recibe_firma', v)} readOnly={!!data.cliente_recibe_firma} />
              </div>
            </div>
          </div>
        </div>
      )}

      {((esEntregado && step === 5) || (!esEntregado && step === 4)) && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <SectionTitle icon={<FileText size={18} />} title="Observaciones" />
          <Field label="Comentarios o detalles adicionales al ingreso">
            <textarea value={data.observaciones} onChange={e => update('observaciones', e.target.value)} className="input min-h-[100px] resize-y" placeholder="Anote cualquier observación relevante." />
          </Field>
          {esEntregado && (
            <Field label="Observaciones de entrega" className="mt-3">
              <textarea value={data.observaciones_entrega || ''} onChange={e => update('observaciones_entrega', e.target.value)} className="input min-h-[100px] resize-y" placeholder="Observaciones al momento del retiro" />
            </Field>
          )}
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
            <p className="text-sm text-blue-900 font-medium mb-2">Resumen del ingreso</p>
            <div className="text-xs text-blue-800 space-y-1">
              <p>• Empresa: <span className="font-medium">{data.nombre_empresa || '—'}</span></p>
              <p>• Vehículo: <span className="font-medium">{data.patente} · {data.marca} {data.modelo}</span></p>
              <p>• Servicios: <span className="font-medium">{(data.servicios || []).length + (data.servicios_otros ? 1 : 0)} marcados</span></p>
              <p>• Equipamiento: <span className="font-medium">{(data.equipamiento || []).length + (data.equipamiento_otros ? 1 : 0)} marcados</span></p>
              <p>• Firma cliente: <span className="font-medium">{data.cliente_entrega_firma ? '✓ Registrada' : (data.cliente_entrega_sin_firma ? '⚠ Sin firma (con motivo)' : '✗ Pendiente')}</span></p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 sm:justify-between">
        <button onClick={onCancelar} disabled={saving} className="btn-secondary order-2 sm:order-1 disabled:opacity-50">Cancelar</button>
        <div className="flex gap-2 order-1 sm:order-2">
          {step > 1 && <button onClick={() => setStep(step - 1)} disabled={saving} className="btn-secondary flex-1 sm:flex-none disabled:opacity-50"><ChevronLeft size={16} /> Anterior</button>}
          {step < totalSteps && (
            <button onClick={() => puedeAvanzar() && setStep(step + 1)} disabled={!puedeAvanzar() || saving} className="btn-primary flex-1 sm:flex-none disabled:opacity-50 disabled:cursor-not-allowed">
              Siguiente <ChevronRight size={16} />
            </button>
          )}
          {step === totalSteps && (
            <button onClick={intentarGuardar} disabled={saving} className="btn-primary flex-1 sm:flex-none disabled:opacity-50">
              {saving ? <><Loader2 size={16} className="animate-spin" /> Guardando...</> : <><Check size={16} /> Guardar cambios</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FormularioEntrega({ ingreso, onGuardar, onCancelar, saving, showAlert }) {
  const [data, setData] = useState({
    ...ingreso,
    luandi_entrega_fecha: ingreso.luandi_entrega_fecha || new Date().toISOString().split('T')[0],
    luandi_entrega_hora: ingreso.luandi_entrega_hora || new Date().toTimeString().slice(0, 5),
    luandi_entrega_persona: ingreso.luandi_entrega_persona || '',
    cliente_recibe_fecha: ingreso.cliente_recibe_fecha || new Date().toISOString().split('T')[0],
    cliente_recibe_hora: ingreso.cliente_recibe_hora || new Date().toTimeString().slice(0, 5),
    cliente_recibe_persona: ingreso.cliente_recibe_persona || '',
    cliente_recibe_firma: ingreso.cliente_recibe_firma || '',
    observaciones_entrega: ingreso.observaciones_entrega || ''
  });
  const update = (field, value) => setData({ ...data, [field]: value });

  const intentarGuardar = () => {
    if (!data.luandi_entrega_persona) { showAlert('Falta información', 'Indique el nombre del personal Luandi que entrega el vehículo.'); return; }
    if (!data.cliente_recibe_persona) { showAlert('Falta información', 'Indique el nombre del cliente que recibe el vehículo.'); return; }
    if (!data.cliente_recibe_firma) {
      showAlert('Falta la firma de conformidad', 'La firma del cliente al recibir el vehículo es obligatoria. Por favor solicite la firma antes de confirmar la entrega.');
      return;
    }
    onGuardar(data);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Entrega del vehículo N°{ingreso.n_control}</h2>
        <p className="text-sm text-slate-500">{ingreso.nombre_empresa} · {formatPatente(ingreso.patente)} · {ingreso.marca} {ingreso.modelo}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <SectionTitle icon={<Wrench size={18} />} title="Personal Luandi entrega el vehículo" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
          <Field label="Fecha"><input type="date" value={data.luandi_entrega_fecha} onChange={e => update('luandi_entrega_fecha', e.target.value)} className="input" /></Field>
          <Field label="Hora"><input type="time" value={data.luandi_entrega_hora} onChange={e => update('luandi_entrega_hora', e.target.value)} className="input" /></Field>
          <div className="sm:col-span-2"><SelectConOtro label="Entregado por (Luandi) *" valor={data.luandi_entrega_persona} opciones={PERSONAL_LUANDI_CATALOGO} onChange={(v) => update('luandi_entrega_persona', v)} placeholder="Nombre del personal Luandi" uppercase={false} /></div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <SectionTitle icon={<Building2 size={18} />} title="Cliente recibe el vehículo" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
          <Field label="Fecha"><input type="date" value={data.cliente_recibe_fecha} onChange={e => update('cliente_recibe_fecha', e.target.value)} className="input" /></Field>
          <Field label="Hora"><input type="time" value={data.cliente_recibe_hora} onChange={e => update('cliente_recibe_hora', e.target.value)} className="input" /></Field>
          <Field label="Recibido por (cliente) *" className="sm:col-span-2"><input type="text" value={data.cliente_recibe_persona} onChange={e => update('cliente_recibe_persona', e.target.value)} className="input" placeholder="Nombre completo de quien retira el vehículo" /></Field>
          <div className="sm:col-span-2">
            <SignaturePad label="Firma del cliente (conformidad de retiro) *" value={data.cliente_recibe_firma} onChange={(v) => update('cliente_recibe_firma', v)} />
            <p className="text-xs text-slate-500 mt-1">La firma del cliente confirma la conformidad con los servicios realizados. <strong>Esta firma es obligatoria.</strong></p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <SectionTitle icon={<FileText size={18} />} title="Observaciones de entrega" />
        <Field label="Observaciones adicionales al momento del retiro">
          <textarea value={data.observaciones_entrega} onChange={e => update('observaciones_entrega', e.target.value)} className="input min-h-[100px] resize-y" placeholder="Anote cualquier detalle relevante al momento de la entrega" />
        </Field>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 sm:justify-between">
        <button onClick={onCancelar} disabled={saving} className="btn-secondary order-2 sm:order-1 disabled:opacity-50">Cancelar</button>
        <button onClick={intentarGuardar} disabled={saving} className="btn-primary order-1 sm:order-2 disabled:opacity-50">
          {saving ? <><Loader2 size={16} className="animate-spin" /> Guardando...</> : <><Check size={16} /> Confirmar entrega</>}
        </button>
      </div>
    </div>
  );
}

function HistorialView({ ingresos, totalDelPeriodo, periodoLabel, esMesActual, opcionesEmpresa, filterPatente, filterEmpresas, filterTipos, filterEstados, filterServicios, filterEquipamientos, setFilterPatente, setFilterEmpresas, setFilterTipos, setFilterEstados, setFilterServicios, setFilterEquipamientos, onAbrirSelector, onVer, onEntregar, onEditar, onRevertir, onEliminar, onExportarPeriodo, onPDFRespaldos, onNuevo }) {
  const hayFiltros = filterPatente || filterEmpresas.length || filterTipos.length || filterEstados.length || filterServicios.length || filterEquipamientos.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Historial de Ingresos</h2>
            <p className="text-sm text-slate-500">
              {ingresos.length} de {totalDelPeriodo} registros
              {hayFiltros && <span className="ml-2 text-blue-700 font-medium">· filtros activos</span>}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={onPDFRespaldos} className="btn-secondary">
              <FileText size={16} /> <span className="hidden sm:inline">PDF respaldos</span> ({ingresos.length})
            </button>
            <button onClick={onExportarPeriodo} className="btn-secondary">
              <Download size={16} /> <span className="hidden sm:inline">Excel mes</span> ({ingresos.length})
            </button>
            <button onClick={onNuevo} className="btn-primary"><Plus size={16} /> Nuevo</button>
          </div>
        </div>

        <button onClick={onAbrirSelector} className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between hover:from-blue-100 hover:to-indigo-100 transition-colors text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white"><Calendar size={20} /></div>
            <div>
              <p className="text-xs text-blue-700 font-medium">{esMesActual ? 'Mes actual' : 'Período seleccionado'}</p>
              <p className="font-bold text-blue-900">{periodoLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-blue-700">
            <span className="text-sm font-medium hidden sm:inline">Cambiar período</span>
            <FolderOpen size={18} />
          </div>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={filterPatente} onChange={e => setFilterPatente(e.target.value)} placeholder="Buscar por patente..." className="input pl-9" />
          </div>
          <MultiSelect icon={<Building2 size={16} />} label="Empresa" placeholder="Todas las empresas" femenino
            opciones={opcionesEmpresa} seleccion={filterEmpresas} onChange={setFilterEmpresas} />
          <MultiSelect icon={<Car size={16} />} label="Tipo" placeholder="Todos los tipos de vehículo"
            opciones={TIPOS_VEHICULO.map(t => ({ value: t, label: t }))} seleccion={filterTipos} onChange={setFilterTipos} />
          <MultiSelect icon={<Clock size={16} />} label="Estado" placeholder="Todos los estados"
            opciones={ESTADOS_OPCIONES} seleccion={filterEstados} onChange={setFilterEstados} />
          <MultiSelect icon={<Wrench size={16} />} label="Servicios" placeholder="Todos los servicios"
            opciones={SERVICIOS_CATALOGO.map(s => ({ value: s.nombre, label: s.nombre }))} seleccion={filterServicios} onChange={setFilterServicios} />
          <MultiSelect icon={<Wrench size={16} />} label="Equipamiento" placeholder="Todo el equipamiento"
            opciones={EQUIPAMIENTO_CATALOGO.map(eq => ({ value: eq.nombre, label: eq.nombre }))} seleccion={filterEquipamientos} onChange={setFilterEquipamientos} />
        </div>
        {hayFiltros && (
          <button onClick={() => { setFilterPatente(''); setFilterEmpresas([]); setFilterTipos([]); setFilterEstados([]); setFilterServicios([]); setFilterEquipamientos([]); }} className="mt-3 text-xs text-blue-700 hover:text-blue-900 flex items-center gap-1">
            <X size={12} /> Limpiar filtros
          </button>
        )}
      </div>

      {ingresos.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <ClipboardList className="mx-auto text-slate-300 mb-3" size={48} />
          <p className="text-slate-500 font-medium">{totalDelPeriodo === 0 ? `No hay registros en ${periodoLabel}` : 'No hay registros que coincidan'}</p>
          <p className="text-sm text-slate-400 mt-1">{totalDelPeriodo === 0 ? 'Cambie de período o cree un nuevo ingreso' : 'Pruebe ajustar los filtros'}</p>
          {totalDelPeriodo === 0 && (
            <button onClick={onAbrirSelector} className="btn-secondary mt-4"><FolderOpen size={16} /> Ver otros períodos</button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">N°</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">Empresa</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">Vehículo</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">Patente</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">Fecha</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">Estado</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-700">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ingresos.map(i => (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-blue-700">#{i.n_control}</td>
                    <td className="px-4 py-3 text-slate-900">{i.nombre_empresa}</td>
                    <td className="px-4 py-3 text-slate-600">{i.marca} {i.modelo}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">{formatPatente(i.patente)}</td>
                    <td className="px-4 py-3 text-slate-600">{new Date(i.fecha_creacion).toLocaleDateString('es-CL')}</td>
                    <td className="px-4 py-3"><EstadoBadge estado={i.estado} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <IconBtn onClick={() => onVer(i)} icon={<Eye size={14} />} title="Ver" />
                        <IconBtn onClick={() => onEditar(i)} icon={<Edit2 size={14} />} title="Editar" />
                        {i.estado === 'en_proceso' && <IconBtn onClick={() => onEntregar(i)} icon={<Check size={14} />} title="Registrar entrega" color="green" />}
                        {i.estado === 'entregado' && <IconBtn onClick={() => onRevertir(i)} icon={<RotateCcw size={14} />} title="Revertir a en proceso" color="amber" />}
                        <IconBtn onClick={() => onEliminar(i.id)} icon={<Trash2 size={14} />} title="Eliminar" color="red" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {ingresos.map(i => (
              <div key={i.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs text-slate-500">N°{i.n_control} · {new Date(i.fecha_creacion).toLocaleDateString('es-CL')}</p>
                    <p className="font-bold text-slate-900">{i.nombre_empresa}</p>
                    <p className="text-sm text-slate-600">{i.marca} {i.modelo} · <span className="font-mono">{formatPatente(i.patente)}</span></p>
                  </div>
                  <EstadoBadge estado={i.estado} />
                </div>
                <div className="flex gap-1 mt-3 pt-3 border-t border-slate-100 flex-wrap">
                  <button onClick={() => onVer(i)} className="flex-1 text-xs py-2 px-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium">Ver</button>
                  <button onClick={() => onEditar(i)} className="flex-1 text-xs py-2 px-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium">Editar</button>
                  {i.estado === 'en_proceso' ? (
                    <button onClick={() => onEntregar(i)} className="flex-1 text-xs py-2 px-2 rounded-md bg-green-600 hover:bg-green-700 text-white font-medium">Entregar</button>
                  ) : (
                    <button onClick={() => onRevertir(i)} className="flex-1 text-xs py-2 px-2 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-800 font-medium">Revertir</button>
                  )}
                  <button onClick={() => onEliminar(i.id)} className="text-xs py-2 px-3 rounded-md bg-red-50 hover:bg-red-100 text-red-700 font-medium"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function DetalleView({ ingreso, onVolver, onPDF, onEntregar, onEditar, onRevertir }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Ingreso N°{ingreso.n_control}</h2>
            <EstadoBadge estado={ingreso.estado} />
          </div>
          <p className="text-sm text-slate-500">Creado el {new Date(ingreso.fecha_creacion).toLocaleString('es-CL')}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={onVolver} className="btn-secondary"><ChevronLeft size={16} /> Volver</button>
          <button onClick={onPDF} className="btn-secondary"><FileText size={16} /> PDF</button>
          <button onClick={onEditar} className="btn-secondary"><Edit2 size={16} /> Editar</button>
          {ingreso.estado === 'en_proceso' && <button onClick={onEntregar} className="btn-primary"><Check size={16} /> Entregar</button>}
          {ingreso.estado === 'entregado' && (
            <button onClick={onRevertir} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-sm font-medium transition-colors">
              <RotateCcw size={16} /> Revertir entrega
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DetalleCard title="Datos del vehículo" icon={<Car size={18} />}>
          <DetalleRow label="Empresa" value={ingreso.nombre_empresa} />
          <DetalleRow label="Patente" value={formatPatente(ingreso.patente)} />
          <DetalleRow label="Tipo" value={ingreso.tipo_vehiculo} />
          <DetalleRow label="Marca" value={ingreso.marca} />
          <DetalleRow label="Modelo" value={ingreso.modelo} />
          <DetalleRow label="Kilometraje" value={ingreso.kilometraje ? `${Number(ingreso.kilometraje).toLocaleString('es-CL')} km` : '—'} />
        </DetalleCard>

        <DetalleCard title="Servicios y equipamiento" icon={<Wrench size={18} />}>
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Servicios realizados</p>
            {(ingreso.servicios || []).length === 0 && !ingreso.servicios_otros ? (
              <p className="text-sm text-slate-400">Ninguno marcado</p>
            ) : (
              <ul className="text-sm text-slate-700 space-y-0.5">
                {(ingreso.servicios || []).map(s => {
                  const serv = SERVICIOS_CATALOGO.find(x => x.nombre === s);
                  const cantidad = serv && serv.campo ? ingreso[serv.campo] : null;
                  return (
                    <li key={s}>• {s}{cantidad && <span className="font-semibold text-blue-700"> — {cantidad} {serv.unidad}</span>}</li>
                  );
                })}
                {ingreso.servicios_otros && <li>• {ingreso.servicios_otros}</li>}
              </ul>
            )}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-1">Equipamiento (cambio)</p>
            {(ingreso.equipamiento || []).length === 0 && !ingreso.equipamiento_otros ? (
              <p className="text-sm text-slate-400">Ninguno marcado</p>
            ) : (
              <ul className="text-sm text-slate-700 space-y-0.5">
                {(ingreso.equipamiento || []).map(s => {
                  const equipo = EQUIPAMIENTO_CATALOGO.find(e => e.nombre === s);
                  const cantidad = equipo && equipo.campo ? ingreso[equipo.campo] : null;
                  return (
                    <li key={s}>• {s}{cantidad && <span className="font-semibold text-blue-700"> — {cantidad} {equipo.unidad}</span>}</li>
                  );
                })}
                {ingreso.equipamiento_otros && <li>• {ingreso.equipamiento_otros}</li>}
              </ul>
            )}
          </div>
        </DetalleCard>

        <DetalleCard title="Recepción (cliente → Luandi)" icon={<Building2 size={18} />}>
          <DetalleRow label="Cliente entrega" value={`${ingreso.cliente_entrega_fecha || '—'} ${ingreso.cliente_entrega_hora || ''}`} />
          <DetalleRow label="Entregado por" value={ingreso.cliente_entrega_persona} />
          <DetalleRow label="Luandi recibe" value={`${ingreso.luandi_recibe_fecha || '—'} ${ingreso.luandi_recibe_hora || ''}`} />
          <DetalleRow label="Recibido por" value={ingreso.luandi_recibe_persona} />
          {ingreso.cliente_entrega_firma && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2">Firma de entrega (cliente)</p>
              <img src={ingreso.cliente_entrega_firma} alt="Firma" className="border border-slate-200 rounded-lg bg-white max-h-24" />
            </div>
          )}
          {ingreso.cliente_entrega_sin_firma && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <div className="p-2 bg-amber-50 border border-amber-200 rounded text-xs">
                <p className="font-medium text-amber-900">⚠ Ingreso sin firma del cliente</p>
                <p className="text-amber-700 mt-1"><strong>Motivo:</strong> {ingreso.cliente_entrega_motivo_sin_firma}</p>
              </div>
            </div>
          )}
        </DetalleCard>

        <DetalleCard title="Entrega (Luandi → cliente)" icon={<PenLine size={18} />}>
          {ingreso.estado === 'entregado' ? (
            <>
              <DetalleRow label="Luandi entrega" value={`${ingreso.luandi_entrega_fecha || '—'} ${ingreso.luandi_entrega_hora || ''}`} />
              <DetalleRow label="Entregado por" value={ingreso.luandi_entrega_persona} />
              <DetalleRow label="Cliente recibe" value={`${ingreso.cliente_recibe_fecha || '—'} ${ingreso.cliente_recibe_hora || ''}`} />
              <DetalleRow label="Recibido por" value={ingreso.cliente_recibe_persona} />
              {ingreso.cliente_recibe_firma && (
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <p className="text-xs font-medium text-slate-500 mb-2">Firma de conformidad (cliente)</p>
                  <img src={ingreso.cliente_recibe_firma} alt="Firma" className="border border-slate-200 rounded-lg bg-white max-h-24" />
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-4">
              <Clock className="mx-auto text-amber-500 mb-2" size={32} />
              <p className="text-sm text-slate-600">Pendiente de entrega</p>
              <button onClick={onEntregar} className="btn-primary mt-3"><Check size={16} /> Registrar entrega</button>
            </div>
          )}
        </DetalleCard>
      </div>

      {(ingreso.observaciones || ingreso.observaciones_entrega) && (
        <DetalleCard title="Observaciones" icon={<FileText size={18} />}>
          {ingreso.observaciones && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Al ingreso</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{ingreso.observaciones}</p>
            </div>
          )}
          {ingreso.observaciones_entrega && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-1">A la entrega</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{ingreso.observaciones_entrega}</p>
            </div>
          )}
        </DetalleCard>
      )}
    </div>
  );
}

function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  );
}

function SectionTitle({ icon, title }) {
  return (
    <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
      <div className="text-blue-700">{icon}</div>
      <h3 className="font-semibold text-slate-900">{title}</h3>
    </div>
  );
}

function IconBtn({ onClick, icon, title, color = 'slate' }) {
  const colors = {
    slate: 'text-slate-600 hover:bg-slate-100',
    green: 'text-green-700 hover:bg-green-50',
    amber: 'text-amber-700 hover:bg-amber-50',
    red: 'text-red-600 hover:bg-red-50'
  };
  return <button onClick={onClick} title={title} className={`p-1.5 rounded-md ${colors[color]}`}>{icon}</button>;
}

function DetalleCard({ title, icon, children }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <SectionTitle icon={icon} title={title} />
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function DetalleRow({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-900 font-medium text-right">{value || '—'}</span>
    </div>
  );
}

function generarBloqueReporteIndividual(i, pageBreakAntes = false) {
  const servicios = SERVICIOS_CATALOGO.map(s => {
    const marcado = (i.servicios || []).includes(s.nombre);
    const cantidad = s.campo ? i[s.campo] : null;
    const cantidadHTML = (marcado && cantidad) ? ` <b style="color:#1e40af">— ${cantidad} ${s.unidad}</b>` : '';
    return `<tr><td>${s.nombre}${cantidadHTML}</td><td style="text-align:center;width:30px">${marcado ? '✓' : ''}</td></tr>`;
  }).join('');

  const equipos = EQUIPAMIENTO_CATALOGO.map(eq => {
    const marcado = (i.equipamiento || []).includes(eq.nombre);
    const cantidad = eq.campo ? i[eq.campo] : null;
    const cantidadHTML = (marcado && cantidad) ? ` <b style="color:#1e40af">— ${cantidad} ${eq.unidad}</b>` : '';
    return `<tr><td>${eq.nombre}${cantidadHTML}</td><td style="text-align:center;width:30px">${marcado ? '✓' : ''}</td></tr>`;
  }).join('');

  const firmaIngresoHTML = i.cliente_entrega_firma
    ? `<img src="${i.cliente_entrega_firma}" class="firma-img" />`
    : (i.cliente_entrega_sin_firma
        ? `<div style="font-size:9px;color:#92400e;padding:2px;text-align:center;line-height:1.2"><b>SIN FIRMA</b><br/><span style="font-size:8px">${(i.cliente_entrega_motivo_sin_firma || '').substring(0, 100)}</span></div>`
        : `<span style="color:#94a3b8;font-size:10px">Firma cliente - Ingreso</span>`);

  const firmaRetiroHTML = i.cliente_recibe_firma
    ? `<img src="${i.cliente_recibe_firma}" class="firma-img" />`
    : `<span style="color:#94a3b8;font-size:10px">Firma cliente - Retiro</span>`;

  return `
<div class="reporte-container" ${pageBreakAntes ? 'style="page-break-before:always"' : ''}>
  <div class="header">
    <div class="header-title">CONTROL DE INGRESO Y ENTREGA DE VEHICULO</div>
    <div class="logo">LUANDI SERVICIOS SPA<br><span style="font-size:9px;font-weight:normal">SERVICIOS INTEGRALES</span></div>
  </div>
  <div class="n-control">N°${i.n_control}</div>
  <div class="section-title">DATOS DE INGRESO</div>
  <table>
    <tr><td class="label">NOMBRE EMPRESA:</td><td>${i.nombre_empresa || ''}</td><td class="label">N° PATENTE:</td><td>${formatPatente(i.patente)}</td></tr>
    <tr><td class="label">TIPO DE VEHICULO:</td><td>${i.tipo_vehiculo || ''}</td><td class="label">MODELO VEHICULO:</td><td>${i.modelo || ''}</td></tr>
    <tr><td class="label">MARCA DE VEHICULO:</td><td>${i.marca || ''}</td><td class="label">KILOMETRAJE:</td><td>${i.kilometraje || ''}</td></tr>
  </table>
  <div class="section-title">SERVICIOS REALIZADOS</div>
  <table class="checkbox-table">
    <tr>
      <td style="width:50%;padding:0;vertical-align:top">
        <table style="border:none">
          <tr><td style="font-weight:bold;text-align:center;background:#f1f5f9">SERVICIOS</td><td style="font-weight:bold;text-align:center;background:#f1f5f9;width:30px">(x)</td></tr>
          ${servicios}
          <tr><td>Otros: ${i.servicios_otros || ''}</td><td></td></tr>
        </table>
      </td>
      <td style="width:50%;padding:0;vertical-align:top">
        <table style="border:none">
          <tr><td style="font-weight:bold;text-align:center;background:#f1f5f9">EQUIPAMIENTO (cambio)</td><td style="font-weight:bold;text-align:center;background:#f1f5f9;width:30px">(x)</td></tr>
          ${equipos}
          <tr><td>Otros: ${i.equipamiento_otros || ''}</td><td></td></tr>
        </table>
      </td>
    </tr>
  </table>
  <div class="section-title">CLIENTE</div>
  <table>
    <tr>
      <td class="label">FECHA:</td><td>${i.cliente_entrega_fecha || ''}</td>
      <td class="label">HORA:</td><td>${i.cliente_entrega_hora || ''}</td>
      <td class="label">FECHA:</td><td>${i.cliente_recibe_fecha || ''}</td>
      <td class="label">HORA:</td><td>${i.cliente_recibe_hora || ''}</td>
    </tr>
    <tr>
      <td class="label">ENTREGADO POR:</td><td colspan="3">${i.cliente_entrega_persona || ''}</td>
      <td class="label">RECIBIDO POR:</td><td colspan="3">${i.cliente_recibe_persona || ''}</td>
    </tr>
    <tr>
      <td colspan="4" class="firma-box">${firmaIngresoHTML}</td>
      <td colspan="4" class="firma-box">${firmaRetiroHTML}</td>
    </tr>
  </table>
  <div class="section-title">PERSONAL LUANDI</div>
  <table>
    <tr>
      <td class="label">FECHA:</td><td>${i.luandi_recibe_fecha || ''}</td>
      <td class="label">HORA:</td><td>${i.luandi_recibe_hora || ''}</td>
      <td class="label">FECHA:</td><td>${i.luandi_entrega_fecha || ''}</td>
      <td class="label">HORA:</td><td>${i.luandi_entrega_hora || ''}</td>
    </tr>
    <tr>
      <td class="label">RECIBIDO POR:</td><td colspan="3">${i.luandi_recibe_persona || ''}</td>
      <td class="label">ENTREGADO POR:</td><td colspan="3">${i.luandi_entrega_persona || ''}</td>
    </tr>
  </table>
  <table>
    <tr><td class="label">OBSERVACIONES</td></tr>
    <tr><td style="height:60px;vertical-align:top">${(i.observaciones || '').replace(/\n/g, '<br>')}${i.observaciones_entrega ? '<br><br><b>Entrega:</b> ' + i.observaciones_entrega.replace(/\n/g, '<br>') : ''}</td></tr>
  </table>
  <div class="footer">
    <b>Luandi Servicios SPA</b> · Manzana 10, Sitio 11, Barrio Industrial Puerto Seco · Fono: 963458567 · contacto@luandiservicios.com
  </div>
</div>`;
}

function getEstilosReporte() {
  return `
@page { size: A4; margin: 1cm; }
* { box-sizing: border-box; }
body { font-family: Arial, sans-serif; font-size: 11px; color: #1e293b; margin: 0; padding: 0; }
.reporte-container { width: 100%; max-width: 19cm; margin: 0 auto; padding: 8px 0; }
.header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #1e40af; padding-bottom: 8px; margin-bottom: 8px; }
.header-title { font-size: 14px; font-weight: bold; letter-spacing: 0.3px; }
.logo { text-align: right; font-size: 13px; font-weight: bold; color: #1e40af; line-height: 1.2; }
.n-control { text-align: center; font-size: 24px; font-weight: bold; color: #dc2626; letter-spacing: 0.5px; margin: 6px 0 10px; }
.section-title { background: #1e40af; color: #fff; font-weight: bold; font-size: 11px; padding: 4px 8px; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.3px; }
table { width: 100%; border-collapse: collapse; margin-bottom: 2px; }
td { border: 1px solid #cbd5e1; padding: 4px 6px; vertical-align: top; font-size: 10px; }
td.label { background: #f1f5f9; font-weight: bold; font-size: 9px; white-space: nowrap; color: #334155; }
.checkbox-table > tbody > tr > td { border: 1px solid #cbd5e1; padding: 0; }
.checkbox-table table { margin: 0; }
.checkbox-table table td { border: 0; border-bottom: 1px solid #e2e8f0; padding: 3px 6px; }
.firma-box { height: 110px; text-align: center; vertical-align: middle; }
.firma-img { max-height: 100px; max-width: 95%; object-fit: contain; }
.footer { margin-top: 10px; padding-top: 6px; border-top: 1px solid #cbd5e1; font-size: 8px; color: #64748b; text-align: center; }
.respaldo-cover { text-align: center; padding: 24px 0; border-bottom: 2px solid #1e40af; margin-bottom: 12px; }
.respaldo-cover h1 { font-size: 18px; color: #1e40af; margin: 0 0 6px; }
.respaldo-cover p { font-size: 11px; color: #475569; margin: 2px 0; }
@media print { .no-print { display: none; } }
`;
}

function generarHTMLReporte(ingreso) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Ingreso N°${ingreso.n_control} - Luandi Servicios</title>
<style>${getEstilosReporte()}</style>
</head>
<body>
${generarBloqueReporteIndividual(ingreso)}
</body>
</html>`;
}

function generarHTMLRespaldosMes(ingresosList, periodoLabel, filtros = {}) {
  const { empresas = [], tipos = [], servicios = [], equipamientos = [] } = filtros;
  const lineasFiltro = [];
  if (empresas.length) lineasFiltro.push(`Empresa: ${empresas.join(', ')}`);
  if (tipos.length) lineasFiltro.push(`Tipo: ${tipos.join(', ')}`);
  if (servicios.length) lineasFiltro.push(`Servicio: ${servicios.join(', ')}`);
  if (equipamientos.length) lineasFiltro.push(`Equipamiento: ${equipamientos.join(', ')}`);
  const filtroTexto = lineasFiltro.length ? ` · ${lineasFiltro.join(' · ')}` : '';
  const cover = `
<div class="respaldo-cover">
  <h1>RESPALDOS DE INGRESOS</h1>
  <p><b>Luandi Servicios SPA</b></p>
  <p>Período: ${periodoLabel}${filtroTexto}</p>
  <p>${ingresosList.length} ${ingresosList.length === 1 ? 'registro' : 'registros'} · Generado el ${new Date().toLocaleDateString('es-CL')}</p>
</div>`;
  // Cada reporte en su propia hoja (salto de página antes de cada uno)
  const bloques = ingresosList.map(i => generarBloqueReporteIndividual(i, true)).join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Respaldos ${periodoLabel} - Luandi Servicios</title>
<style>${getEstilosReporte()}</style>
</head>
<body>
${cover}
${bloques}
</body>
</html>`;
}

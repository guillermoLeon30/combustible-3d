// Textos y datos que muestra el visor. Se pueden corregir aquí sin volver a exportar el modelo.
// "falta" es lo que todavía no está confirmado en sitio: sale resaltado en la ficha.

export const ZONAS = [
  {id: 'tanques', nombre: 'Tanques y bombas', mira: [1, .75, .95]},
  {id: 'G-C-01', nombre: 'Generador G-C-01', mira: [-1, .8, .7]},
  {id: 'G-C-02', nombre: 'Generador G-C-02', mira: [-1, .8, .7]},
  {id: 'G-C-03', nombre: 'Generador G-C-03', mira: [-1, .8, .7]},
  {id: 'C3', nombre: 'POWER ROOM C3', mira: [.1, .75, 1]},
];

// color: el que usa la web para esa capa; si no hay, queda el color del modelo
export const CAPAS = [
  {grupo: 'Equipos', capas: [['tanque', 'Tanques'], ['bomba', 'Bombas'], ['valvula', 'Válvulas y filtros'], ['generador', 'Generadores'], ['tablero', 'Tableros'], ['sensor', 'Sensores']]},
  {grupo: 'Tuberías', capas: [['s1', 'Sistema 1', '#c62f28'], ['s2', 'Sistema 2', '#1f4fc0'], ['comun', 'Tramos comunes', '#b8741a']]},
  {grupo: 'Rutas de cable', capas: [['c-sen1', 'Sensores 01C', '#ee6f80'], ['c-sen2', 'Sensores 02C', '#2f9fe6'], ['c-senr', 'Sensores generadores', '#1fae2e'], ['c-bom1', 'Bombas 01C', '#f08a00'], ['c-bom2', 'Bombas 02C', '#9a4fe0'], ['c-val', 'Válvulas generadores', '#a3b100']]},
  {grupo: 'Obra', capas: [['pozo', 'Pozos y ductos'], ['muro', 'Muros'], ['obra', 'Piso y losas']]},
];

const ALTURAS = 'Largo tomado del modelo, sin reserva. Depende de alturas supuestas.';
const DUCTO = 'Un ducto por tipo de cable, en los ductos existentes';
const ORDEN = 'Se asumió que las dos primeras bombas de los planos son FP-01C-1 y 2, y las otras dos FP-02C-1 y 2.';

const tanque = (n, tb) => ({titulo: `FUEL-TANK-0${n}C`, texto: 'Tanque de almacenamiento de diésel', datos: [
  ['Diámetro', '1,915 m'], ['Cuerpo cilíndrico', '3,31 m'], ['Por metro de nivel', '2.880 litros'], ['Sensores', `LT-10${n} y LSL-10${n}, al ${tb}`]],
  falta: 'El diámetro. El registro de combustible dice 1,915 m, pero el ensamblaje de SolidWorks lo dibuja de 1,72 m.'});
const bomba = (n, k, tb, w, m) => ({titulo: `FP-0${n}C-${k}`, texto: `Bomba del sistema ${n}`, datos: [
  ['Potencia', '3 hp'], ['Tablero', tb], ['Cable de fuerza', `-${w}, unos ${m} m`]], falta: ORDEN});
const radar = (n, tb, m) => ({titulo: `LT-10${n}`, texto: `Nivel continuo del tanque 0${n}C`, datos: [
  ['Equipo', 'Radar VEGAPULS 31'], ['Señal', '4-20 mA'], ['Va a', tb], ['Cable', `-W2, unos ${m} m`]], falta: 'La posición sobre el techo del tanque es una propuesta.'});
const boya = (n, tb, m) => ({titulo: `LSL-10${n}`, texto: `Nivel bajo del tanque 0${n}C`, datos: [
  ['Señal', 'Contacto seco'], ['Va a', tb], ['Cable', `-W3, unos ${m} m`]], falta: 'La posición sobre el techo del tanque es una propuesta.'});
const murphy = (n, g, w, m) => ({titulo: `LT-10${n}`, texto: `Nivel del tanque diario de ${g}`, datos: [
  ['Equipo', 'Murphy 3037, resistivo'], ['Va a', 'REPARTICION, y de ahí a los dos tableros de bombeo'], ['Cable', `-${w}, unos ${m} m`]], falta: 'El punto exacto donde está instalado.'});
const valvula = (g, a, b, m) => ({titulo: `EV-${g}`, texto: `Válvula de llenado de ${g}`, datos: [
  ['Actuador', 'J4C-S35'], ['Mando', 'Los dos tableros de bombeo, por REPARTICION'], ['Sin energía', 'Se queda en la posición en que estaba'], ['Cables', `-${a} y -${b}, unos ${m} m cada uno`]]});
const generador = g => ({titulo: g, texto: 'Generador', datos: [['Llenado', `Válvula EV-${g}`]], falta: 'La posición sale de la planta. La forma y la altura del equipo son aproximadas.'});
const diario = g => ({titulo: `Tanque diario ${g}`, texto: 'Tanque en la base del generador', datos: [['Se llena desde', 'Cualquiera de los dos sistemas']], falta: 'En qué extremo del chasis está.'});
const bombeo = (n, falta) => ({titulo: `TABLERO BOMBEO ${n}`, texto: `Controla las bombas del sistema ${n}`, datos: [
  ['Control', 'PLC S7-1200 con pantalla HMI'], ['Bombas', `FP-0${n}C-1 y FP-0${n}C-2`], ['Puede llenar', 'Cualquier generador']], falta});
const SITIO = 'El sitio dentro del cuarto es una propuesta. La altura de la base es supuesta.';

const PIEZAS = {
  'FUEL-TANK-01C': tanque(1, 'TABLERO BOMBEO 1'), 'FUEL-TANK-02C': tanque(2, 'TABLERO BOMBEO 2'),
  'Cubeto 01C': {titulo: 'Cubeto 01C', texto: 'Contención del tanque 01C'}, 'Cubeto 02C': {titulo: 'Cubeto 02C', texto: 'Contención del tanque 02C'},
  'FP-01C-1': bomba(1, 1, 'TABLERO BOMBEO 1', 'W3', 37), 'FP-01C-2': bomba(1, 2, 'TABLERO BOMBEO 1', 'W4', 38),
  'FP-02C-1': bomba(2, 1, 'TABLERO BOMBEO 2', 'W6', 42), 'FP-02C-2': bomba(2, 2, 'TABLERO BOMBEO 2', 'W7', 43),
  'LT-101': radar(1, 'TABLERO BOMBEO 1', 44), 'LT-102': radar(2, 'TABLERO BOMBEO 2', 49),
  'LSL-101': boya(1, 'TABLERO BOMBEO 1', 43), 'LSL-102': boya(2, 'TABLERO BOMBEO 2', 49),
  'LT-103': murphy(3, 'G-C-01', 'W9', 31), 'LT-104': murphy(4, 'G-C-02', 'W10', 26), 'LT-105': murphy(5, 'G-C-03', 'W11', 29),
  'EV-G-C-01': valvula('G-C-01', 'W4', 'W18', 31), 'EV-G-C-02': valvula('G-C-02', 'W5', 'W19', 26), 'EV-G-C-03': valvula('G-C-03', 'W6', 'W20', 30),
  'FILTER-R-01C-1': {titulo: 'FILTER-R-01C-1', texto: 'Filtro de recirculación del tanque 01C'}, 'FILTER-R-02C-1': {titulo: 'FILTER-R-02C-1', texto: 'Filtro de recirculación del tanque 02C'},
  'TABLERO BOMBEO 1': bombeo(1, SITIO), 'TABLERO BOMBEO 2': bombeo(2, SITIO),
  REPARTICION: {titulo: 'REPARTICION', texto: 'Reparte las señales de campo a los dos tableros de bombeo', datos: [['Control', 'No lleva PLC'], ['Recibe', 'Niveles y posición de válvulas de los generadores'], ['Acciona', 'Las válvulas de llenado']], falta: SITIO},
  Electrocanal: {titulo: 'Electrocanal de datos', texto: 'Existente, dentro de los cuartos', datos: [['Lleva', 'Los cables de sensores. La fuerza y las válvulas van en tubería nueva, al lado.']], falta: 'La altura, puesta a 2,60 m del piso.'},
  'Banco de ductos ruta A': {titulo: 'Ductos, ruta A', texto: 'Existentes y vacíos', datos: [['Llevan', 'Cables de TABLERO BOMBEO 1 y REPARTICION']], falta: 'La profundidad (0,60 m supuestos), el diámetro y la cantidad en esta ruta.'},
  'Banco de ductos ruta B': {titulo: 'Ductos, ruta B', texto: 'Existentes y vacíos', datos: [['Llevan', 'Cables de TABLERO BOMBEO 2']], falta: 'La profundidad (0,60 m supuestos), el diámetro y la cantidad en esta ruta.'},
};
for (const g of ['G-C-01', 'G-C-02', 'G-C-03']) { PIEZAS[g] = generador(g); PIEZAS['Tanque diario ' + g] = diario(g); }

// Tuberías y rutas de cable: se eligen enteras, no por tramo
const LINEAS = {
  s1: {titulo: 'Tubería del sistema 1', texto: 'Del tanque 01C a los generadores', datos: [['Tubo', '1½ in, cédula 40']]},
  s2: {titulo: 'Tubería del sistema 2', texto: 'Del tanque 02C a los generadores', datos: [['Tubo', '1½ in, cédula 40']]},
  comun: {titulo: 'Tramos comunes', texto: 'Recirculación y llegada a los generadores, después de unirse los dos sistemas', datos: [['Tubo', '1½ in, cédula 40']]},
  'c-sen1': {titulo: 'Sensores del tanque 01C', texto: 'Al TABLERO BOMBEO 1', datos: [['-W2, LT-101', '44 m'], ['-W3, LSL-101', '43 m'], ['Recorrido', `Ruta A. ${DUCTO}`]], falta: ALTURAS},
  'c-sen2': {titulo: 'Sensores del tanque 02C', texto: 'Al TABLERO BOMBEO 2', datos: [['-W2, LT-102', '49 m'], ['-W3, LSL-102', '49 m'], ['Recorrido', `Ruta B. ${DUCTO}`]], falta: ALTURAS},
  'c-senr': {titulo: 'Sensores de los generadores', texto: 'A REPARTICION', datos: [['-W9, LT-103', '31 m'], ['-W10, LT-104', '26 m'], ['-W11, LT-105', '29 m'], ['Recorrido', `Ruta A. ${DUCTO}`]], falta: ALTURAS},
  'c-bom1': {titulo: 'Fuerza de las bombas del tanque 01C', texto: 'Desde el TABLERO BOMBEO 1', datos: [['-W3, FP-01C-1', '37 m'], ['-W4, FP-01C-2', '38 m'], ['Recorrido', `Ruta A. ${DUCTO}`]], falta: `${ALTURAS} ${ORDEN}`},
  'c-bom2': {titulo: 'Fuerza de las bombas del tanque 02C', texto: 'Desde el TABLERO BOMBEO 2', datos: [['-W6, FP-02C-1', '42 m'], ['-W7, FP-02C-2', '43 m'], ['Recorrido', `Ruta B. ${DUCTO}`]], falta: `${ALTURAS} ${ORDEN}`},
  'c-val': {titulo: 'Válvulas de los generadores', texto: 'Desde REPARTICION. Dos cables por válvula: mando y confirmación', datos: [['-W4 y -W18, EV-G-C-01', '31 m cada uno'], ['-W5 y -W19, EV-G-C-02', '26 m cada uno'], ['-W6 y -W20, EV-G-C-03', '30 m cada uno'], ['Recorrido', `Ruta A. ${DUCTO}`]], falta: ALTURAS},
};
export const esLinea = capa => capa in LINEAS;

export function ficha(nombre, capa) {
  if (LINEAS[capa]) return LINEAS[capa];
  if (PIEZAS[nombre]) return PIEZAS[nombre];
  if (/^Pozo/.test(nombre)) return {titulo: nombre, texto: `Pozo de datos existente, ruta ${nombre[5]}`, falta: 'La profundidad.'};
  if (/CHECK/i.test(nombre)) return {titulo: 'Válvula check', texto: 'Evita que el diésel regrese'};
  if (/FILTRO/i.test(nombre)) return {titulo: 'Filtro de diésel', texto: 'En la llegada al generador'};
  if (/LLAVE/i.test(nombre)) return {titulo: 'Llave de bola', texto: 'Manual, de 1½ in'};
  return null;   // sin ficha: no se puede elegir (muros, pisos, rótulos)
}

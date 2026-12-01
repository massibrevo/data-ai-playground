export type Locale = 'it' | 'en' | 'es';
export type Copy = Record<Locale, string>;

export function copy(it: string, en: string, es: string): Copy {
  return { it, en, es };
}

export const strings = {
  overview: copy('Panoramica', 'Overview', 'Vista general'),
  catalog: copy('Laboratori', 'Labs', 'Laboratorios'),
  glossary: copy('Glossario', 'Glossary', 'Glosario'),
  route: copy('Percorso Full Stack', 'Full-stack path', 'Ruta Full Stack'),
  language: copy('Lingua del playground', 'Playground language', 'Idioma del playground'),
  start: copy('Inizia il percorso', 'Start the path', 'Empieza la ruta'),
  resume: copy('Riprendi il percorso', 'Resume your path', 'Retoma la ruta'),
  explore: copy('Sfoglia i laboratori', 'Browse labs', 'Explora los laboratorios'),
  spotlight: copy('Da provare', 'Try these labs', 'Para probar'),
  allLabs: copy('Tutti i laboratori', 'All labs', 'Todos los laboratorios'),
  lab: copy('Laboratorio', 'Lab', 'Laboratorio'),
  labs: copy('laboratori', 'labs', 'laboratorios'),
  completed: copy('Completati', 'Completed', 'Completados'),
  completedLab: copy('Completato', 'Completed', 'Completado'),
  mark: copy('Segna come completato', 'Mark as completed', 'Marcar como completado'),
  next: copy('Prossimo laboratorio', 'Next lab', 'Siguiente laboratorio'),
  concept: copy('Cosa stai osservando', 'What you are seeing', 'Qué estás observando'),
  tryIt: copy('Prova tu', 'Try it', 'Pruébalo'),
  controls: copy('Controlli', 'Controls', 'Controles'),
  run: copy('Esegui', 'Run', 'Ejecutar'),
  pause: copy('Pausa', 'Pause', 'Pausa'),
  step: copy('Passo', 'Step', 'Paso'),
  reset: copy('Ripristina', 'Reset', 'Restablecer'),
  speed: copy('Velocità', 'Speed', 'Velocidad'),
  ready: copy('Pronto', 'Ready', 'Listo'),
  running: copy('In esecuzione', 'Running', 'En ejecución'),
  paused: copy('In pausa', 'Paused', 'En pausa'),
  finished: copy('Esperimento concluso', 'Experiment finished', 'Experimento terminado'),
  stepUnit: copy('Passo', 'Step', 'Paso'),
  all: copy('Tutti', 'All', 'Todos'),
  search: copy('Cerca per tema o algoritmo', 'Search by topic or algorithm', 'Buscar por tema o algoritmo'),
  noResults: copy('Nessun risultato. Prova con un’altra parola.', 'No results. Try another word.', 'Sin resultados. Prueba otra palabra.'),
  local: copy('Dati sintetici · simulazioni nel browser', 'Synthetic data · browser simulations', 'Datos sintéticos · simulaciones en el navegador'),
  navigation: copy('Navigazione principale', 'Main navigation', 'Navegación principal'),
  openNav: copy('Apri navigazione', 'Open navigation', 'Abrir navegación'),
  closeNav: copy('Chiudi navigazione', 'Close navigation', 'Cerrar navegación'),
  skip: copy('Vai al contenuto', 'Skip to content', 'Ir al contenido'),
  drag: copy('Trascina per ruotare', 'Drag to rotate', 'Arrastra para girar'),
  rotateLeft: copy('Ruota a sinistra', 'Rotate left', 'Girar a la izquierda'),
  rotateRight: copy('Ruota a destra', 'Rotate right', 'Girar a la derecha'),
  rotateUp: copy('Ruota verso l’alto', 'Rotate up', 'Girar hacia arriba'),
  zoomIn: copy('Ingrandisci', 'Zoom in', 'Acercar'),
  zoomOut: copy('Riduci', 'Zoom out', 'Alejar'),
  resetView: copy('Ripristina la vista', 'Reset view', 'Restablecer la vista'),
  perspective: copy('Vista 3D', '3D view', 'Vista 3D'),
  flat: copy('Vista 2D', '2D view', 'Vista 2D'),
  points: copy('Punti', 'Points', 'Puntos'),
  records: copy('Record', 'Records', 'Registros'),
  through: copy('Da dove arrivano i dati e in che modo diventano decisioni. Ogni fase ha un esperimento da modificare, osservare e ripetere.', 'See where data comes from and how it becomes a decision. Every stage has an experiment you can change, observe and repeat.', 'Mira de dónde vienen los datos y cómo se convierten en decisiones. Cada fase incluye un experimento que puedes modificar, observar y repetir.'),
  intro: copy('Simula una pipeline, allena un modello e apri i dati in 3D. Ogni laboratorio ti guida attraverso un esperimento, un passo alla volta.', 'Simulate a pipeline, train a model and explore data in 3D. Every lab guides you through an experiment one step at a time.', 'Simula una canalización, entrena un modelo y explora los datos en 3D. Cada laboratorio te guía por un experimento paso a paso.'),
  glossaryIntro: copy('Le parole che incontri nei laboratori, con una definizione da portare con te.', 'Short definitions for the terms you meet in the labs.', 'Definiciones breves para los términos que encontrarás en los laboratorios.'),
  catalogIntro: copy('Scegli un esperimento, cambia un parametro e osserva cosa succede. Puoi seguirli in ordine o saltare alla domanda che ti interessa.', 'Choose an experiment, change a parameter and see what happens. Follow the path in order or jump to the question you care about.', 'Elige un experimento, cambia un parámetro y mira qué sucede. Sigue la ruta en orden o ve a la pregunta que te interesa.'),
  terms: copy('Termini', 'Terms', 'Términos'),
  dataTable: copy('Dati del grafico', 'Chart data', 'Datos del gráfico'),
};

export function number(locale: Locale, value: number, digits = 0) {
  return value.toLocaleString(locale, { maximumFractionDigits: digits });
}

export function percent(locale: Locale, fraction: number, digits = 1) {
  return fraction.toLocaleString(locale, { style: 'percent', maximumFractionDigits: digits });
}

export function euro(locale: Locale, value: number) {
  return value.toLocaleString(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
}

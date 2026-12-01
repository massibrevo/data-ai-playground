import { copy, type Copy } from './locale';

export const phases = [
  { id: 'ingestione', title: copy('Ingestione', 'Ingestion', 'Ingesta'), description: copy('Porta gli eventi in un sistema e distribuisci il carico.', 'Bring events into a system and distribute the load.', 'Introduce los eventos en un sistema y distribuye la carga.'), example: copy('Dal negozio online al flusso di eventi', 'From the online shop to the event stream', 'De la tienda en línea al flujo de eventos') },
  { id: 'trasformazione', title: copy('Trasformazione', 'Transformation', 'Transformación'), description: copy('Valida e modella i record prima di riusarli.', 'Validate and model records before reusing them.', 'Valida y modela los registros antes de reutilizarlos.'), example: copy('Dagli eventi grezzi a tabelle affidabili', 'From raw events to reliable tables', 'De eventos brutos a tablas fiables') },
  { id: 'sql', title: copy('SQL e storage', 'SQL and storage', 'SQL y almacenamiento'), description: copy('Interroga i dati e osserva il costo di una ricerca.', 'Query data and see the cost of a lookup.', 'Consulta datos y observa el coste de una búsqueda.'), example: copy('Dalle tabelle alle risposte interrogabili', 'From tables to answers you can query', 'De tablas a respuestas consultables') },
  { id: 'analisi', title: copy('Analisi e BI', 'Analytics and BI', 'Analítica y BI'), description: copy('Misura, confronta e comunica ciò che cambia.', 'Measure, compare and communicate what changes.', 'Mide, compara y comunica lo que cambia.'), example: copy('Dalle metriche alla prossima decisione', 'From metrics to the next decision', 'De métricas a la próxima decisión') },
  { id: 'ml', title: copy('Machine Learning', 'Machine Learning', 'Machine Learning'), description: copy('Prevedi, classifica e trova struttura nei dati.', 'Predict, classify and find structure in data.', 'Predice, clasifica y encuentra estructura en los datos.'), example: copy('Dagli esempi a una previsione', 'From examples to a prediction', 'De ejemplos a una predicción') },
  { id: 'deep-learning', title: copy('Deep Learning', 'Deep Learning', 'Deep Learning'), description: copy('Segui gli aggiornamenti di una rete neurale.', 'Trace the updates inside a neural network.', 'Sigue las actualizaciones dentro de una red neuronal.'), example: copy('Dagli errori ai pesi della rete', 'From errors to network weights', 'De los errores a los pesos de la red') },
  { id: 'generativa', title: copy('AI generativa', 'Generative AI', 'IA generativa'), description: copy('Costruisci contesto, citazioni e cicli di verifica.', 'Build context, citations and review loops.', 'Construye contexto, citas y ciclos de revisión.'), example: copy('Dai documenti a una risposta con fonti', 'From documents to an answer with sources', 'De documentos a una respuesta con fuentes') },
  { id: 'produzione', title: copy('Produzione', 'Production', 'Producción'), description: copy('Orchestra le dipendenze e rileva i cambiamenti.', 'Orchestrate dependencies and detect changes.', 'Orquesta dependencias y detecta cambios.'), example: copy('Dai job agli avvisi operativi', 'From jobs to operational alerts', 'De tareas a alertas operativas') },
] as const;

export type PhaseId = typeof phases[number]['id'];
export type Phase = typeof phases[number];

type Brief = {
  id: string;
  phase: PhaseId;
  title: Copy;
  summary: Copy;
  mission: Copy;
  insight: Copy;
  tags: string[];
  spatial?: boolean;
};

export const labs = [
  {
    id: 'stream', phase: 'ingestione', title: copy('Streaming e code', 'Streaming and queues', 'Streaming y colas'),
    summary: copy('Fai scorrere gli ordini da una coda al processore e osserva quando si forma un arretrato.', 'Send orders through a queue to a worker and see when a backlog forms.', 'Envía pedidos de una cola al procesador y observa cuándo se forma un atasco.'),
    mission: copy('Imposta 130 eventi in entrata e una capacità di 70 per tick. Esegui cinque passi, poi riprova con una capacità di 170. Quale regime fa crescere la coda?', 'Set arrivals to 130 and worker capacity to 70 per tick. Advance five steps, then try capacity 170. Which setup grows the queue?', 'Pon 130 eventos de entrada y capacidad de 70 por paso. Avanza cinco pasos y repite con capacidad 170. ¿En qué caso crece la cola?'),
    insight: copy('Ogni tick aggiunge nuovi ordini e il processore ne preleva fino al limite. Se gli arrivi superano la capacità a lungo, la coda cresce. Quando è piena, il modello conta gli eventi scartati.', 'Every tick adds orders and the worker takes as many as capacity allows. If arrivals stay above capacity, the queue grows. Once full, the model counts dropped events.', 'Cada paso añade pedidos y el procesador toma hasta el límite. Si las llegadas superan la capacidad, la cola crece. Al llenarse, el modelo cuenta los eventos descartados.'),
    tags: ['streaming', 'Kafka', 'backpressure'],
  },
  {
    id: 'partition', phase: 'ingestione', title: copy('Partizionamento hash', 'Hash partitioning', 'Particionado hash'),
    summary: copy('Distribuisci record tra partizioni e osserva l’effetto di una chiave dominante.', 'Distribute records across partitions and measure the effect of a dominant key.', 'Distribuye registros entre particiones y mide el efecto de una clave dominante.'),
    mission: copy('Aumenta la concentrazione e cambia il numero di partizioni. Guarda quale partizione riceve la chiave dominante e cosa succede allo sbilanciamento.', 'Increase skew and change the number of partitions. See which partition gets the hot key and what happens to the imbalance.', 'Aumenta la concentración y cambia el número de particiones. Observa qué partición recibe la clave dominante y cómo cambia el desequilibrio.'),
    insight: copy('L’assegnazione usa hash(chiave) modulo il numero di partizioni. Tutti gli eventi con la stessa chiave vanno insieme: aumentare le partizioni non divide una chiave molto frequente.', 'Assignment uses hash(key) modulo the partition count. Events with the same key stay together, so adding partitions does not split a hot key.', 'La asignación usa hash(clave) módulo el número de particiones. Los eventos de una misma clave se quedan juntos, así que añadir particiones no divide una clave muy frecuente.'),
    tags: ['hash', 'skew', 'partition'],
  },
  {
    id: 'medallion', phase: 'trasformazione', title: copy('Lakehouse e qualità', 'Lakehouse and quality', 'Lakehouse y calidad'), spatial: true,
    summary: copy('Segui un ordine attraverso Bronze, Silver e Gold, fino a una tabella pronta per la BI.', 'Follow an order through Bronze, Silver and Gold to a BI-ready table.', 'Sigue un pedido de Bronze a Silver y Gold hasta una tabla lista para BI.'),
    mission: copy('Alza il tasso di errori e avanza nello schema. Apri la tabella di controllo e confronta i duplicati con gli importi non validi.', 'Increase the error rate and step through the diagram. Open the audit table and compare duplicates with invalid amounts.', 'Sube la tasa de errores y avanza por el diagrama. Abre la tabla de control y compara duplicados con importes inválidos.'),
    insight: copy('Bronze conserva il batch grezzo. Silver convalida identificativi e importi e mette da parte gli scarti con un motivo. Gold raggruppa i record validi per area. Lo stesso identificativo permette di seguire il record da una fase all’altra.', 'Bronze keeps the raw batch. Silver validates IDs and amounts and records a reason for rejected rows. Gold groups valid records by region. The same ID lets you trace a row across stages.', 'Bronze conserva el lote bruto. Silver valida identificadores e importes y registra el motivo de los descartes. Gold agrupa registros válidos por región. El mismo identificador permite rastrear cada fila.'),
    tags: ['ETL', 'ELT', 'lineage', 'medallion', 'data quality'],
  },
  {
    id: 'joins', phase: 'trasformazione', title: copy('Join e modello a stella', 'Joins and star schema', 'Joins y esquema en estrella'),
    summary: copy('Collega gli ordini alla dimensione clienti e confronta INNER JOIN e LEFT JOIN.', 'Link orders to a customer dimension and compare INNER JOIN with LEFT JOIN.', 'Relaciona pedidos con la dimensión de clientes y compara INNER JOIN con LEFT JOIN.'),
    mission: copy('Passa da INNER a LEFT. Individua il record con cliente sconosciuto. Poi duplica una chiave della dimensione e controlla quante righe risultano.', 'Switch from INNER to LEFT. Find the order with an unknown customer. Then duplicate a dimension key and check the row count.', 'Cambia de INNER a LEFT. Busca el pedido con cliente desconocido. Luego duplica una clave de la dimensión y comprueba el número de filas.'),
    insight: copy('La tabella dei fatti conserva una riga per ordine. La dimensione aggiunge attributi descrittivi. Una chiave duplicata nella dimensione moltiplica le righe del join e può gonfiare la somma del fatturato.', 'The fact table has one row per order. The dimension adds descriptive attributes. A duplicate dimension key multiplies join rows and can inflate total revenue.', 'La tabla de hechos conserva una fila por pedido. La dimensión añade atributos. Una clave duplicada multiplica filas del join y puede inflar los ingresos.'),
    tags: ['inner join', 'left join', 'star schema', 'data modeling', 'dimensional'],
  },
  {
    id: 'sql', phase: 'sql', title: copy('Query SQL nel browser', 'SQL queries in the browser', 'Consultas SQL en el navegador'),
    summary: copy('Esegui query SQLite su tabelle di ordini e clienti, con esempi modificabili.', 'Run SQLite queries on order and customer tables with editable examples.', 'Ejecuta consultas SQLite sobre pedidos y clientes con ejemplos editables.'),
    mission: copy('Carica il ranking per area, esegui la query e cambia il raggruppamento nella clausola PARTITION BY. Poi prova il funnel per giorno.', 'Load the regional ranking, run it and change the PARTITION BY clause. Then try the daily funnel.', 'Carga la clasificación por área, ejecútala y cambia la cláusula PARTITION BY. Luego prueba el embudo por día.'),
    insight: copy('GROUP BY produce una riga per gruppo. Una funzione finestra calcola un valore nel gruppo e conserva le righe originali. Una CTE dà un nome a un risultato intermedio all’interno della query.', 'GROUP BY emits one row per group. A window function computes within a group while keeping the original rows. A CTE names an intermediate result inside the query.', 'GROUP BY devuelve una fila por grupo. Una función de ventana calcula dentro del grupo y conserva las filas originales. Una CTE da nombre a un resultado intermedio en la consulta.'),
    tags: ['SQLite', 'CTE', 'window function', 'funnel'],
  },
  {
    id: 'index', phase: 'sql', title: copy('Ricerca binaria e indici', 'Binary search and indexes', 'Búsqueda binaria e índices'),
    summary: copy('Confronta quante chiavi legge una scansione rispetto a una ricerca binaria su chiavi ordinate.', 'Compare how many keys a scan inspects against binary search on sorted keys.', 'Compara cuántas claves examinan un recorrido y una búsqueda binaria sobre claves ordenadas.'),
    mission: copy('Cerca una chiave vicina alla fine con l’indice e con la scansione. Aumenta la dimensione della tabella e confronta i passi.', 'Find a key near the end with the index and with the scan. Increase table size and compare the number of steps.', 'Busca una clave cercana al final con el índice y con el recorrido. Aumenta el tamaño de la tabla y compara los pasos.'),
    insight: copy('La ricerca binaria dimezza l’intervallo dopo ogni confronto, grazie all’ordine delle chiavi. Gli indici dei database usano spesso strutture ad albero e pagine su disco. Qui contiamo soltanto i confronti tra chiavi in memoria.', 'Binary search halves the interval after each comparison because the keys are sorted. Database indexes often use tree structures and disk pages. Here we count only in-memory key comparisons.', 'La búsqueda binaria reduce el intervalo a la mitad gracias al orden de las claves. Los índices de bases de datos suelen usar árboles y páginas de disco. Aquí solo contamos comparaciones en memoria.'),
    tags: ['binary search', 'full scan', 'database index', 'complexity'],
  },
  {
    id: 'dashboard', phase: 'analisi', title: copy('Dashboard e funnel', 'Dashboards and funnels', 'Cuadros de mando y embudos'),
    summary: copy('Collega visite, carrelli, ordini e fatturato e osserva l’effetto di un filtro regionale.', 'Connect visits, carts, orders and revenue, and see what a regional filter changes.', 'Relaciona visitas, carritos, pedidos e ingresos y observa el efecto de un filtro regional.'),
    mission: copy('Esegui una settimana, poi attiva la promozione. Confronta il totale con una sola area e individua dove si perdono più utenti nel funnel.', 'Run a week, then activate the promotion. Compare the total with one region and find where the funnel loses the most users.', 'Ejecuta una semana y activa la promoción. Compara el total con una región e identifica dónde pierde más usuarios el embudo.'),
    insight: copy('La conversione è ordini diviso visite. Il fatturato dipende anche dal valore medio dell’ordine. Il filtro regionale cambia il numeratore, il denominatore e il target insieme.', 'Conversion is orders divided by visits. Revenue also depends on average order value. The region filter changes the numerator, denominator and target together.', 'La conversión es pedidos divididos por visitas. Los ingresos también dependen del valor medio del pedido. El filtro regional cambia a la vez numerador, denominador y objetivo.'),
    tags: ['KPI', 'conversion', 'seasonality', 'revenue'],
  },
  {
    id: 'ab', phase: 'analisi', title: copy('Test A/B e incertezza', 'A/B tests and uncertainty', 'Pruebas A/B e incertidumbre'),
    summary: copy('Stima la differenza di conversione tra due gruppi e segui l’intervallo di confidenza.', 'Estimate conversion lift between two groups and watch its confidence interval.', 'Estima la diferencia de conversión entre dos grupos y observa su intervalo de confianza.'),
    mission: copy('Confronta un effetto di 0 e uno di 5 punti percentuali con lo stesso campione. Osserva la posizione dello zero rispetto all’intervallo a fine esperimento.', 'Compare an effect of 0 with 5 percentage points using the same sample size. At the end, see where zero sits relative to the interval.', 'Compara un efecto de 0 con 5 puntos porcentuales usando el mismo tamaño de muestra. Al final, observa dónde queda el cero respecto al intervalo.'),
    insight: copy('L’intervallo normale al 95% si restringe con campioni più grandi, se gruppi e osservazioni sono indipendenti. La decisione va valutata all’orizzonte pianificato. Fermarsi appena l’intervallo esclude zero altera il tasso di falsi positivi.', 'The normal 95% interval narrows as independent samples grow. Evaluate the result at the planned horizon. Stopping as soon as the interval excludes zero changes the false-positive rate.', 'El intervalo normal del 95% se estrecha al crecer las muestras independientes. Evalúa el resultado en el horizonte previsto. Parar cuando el intervalo excluye el cero cambia la tasa de falsos positivos.'),
    tags: ['statistics', 'confidence interval', 'experiment', 'conversion'],
  },
  {
    id: 'forecast', phase: 'analisi', title: copy('Previsione di una serie', 'Time-series forecasting', 'Previsión de series temporales'),
    summary: copy('Confronta una media mobile con l’ultimo valore per prevedere la domanda giornaliera.', 'Compare a moving average with the last known value to forecast daily demand.', 'Compara una media móvil con el último valor para pronosticar la demanda diaria.'),
    mission: copy('Confronta una finestra di 3 e una di 12 giorni. Osserva quale reagisce prima al cambio di domanda e quale ha il MAE più basso per questo scenario.', 'Compare windows of 3 and 12 days. See which responds faster to the demand shift and which has the lower MAE in this scenario.', 'Compara ventanas de 3 y 12 días. Observa cuál reacciona antes al cambio de demanda y cuál tiene menor MAE en este escenario.'),
    insight: copy('Ogni previsione usa soltanto dati precedenti al giorno previsto. Valutiamo con l’errore assoluto medio sugli ultimi giorni. Aumentare la finestra riduce le oscillazioni ma può ritardare la risposta a un cambiamento.', 'Each forecast uses only observations before the target day. We evaluate mean absolute error on held-out days. A larger window reduces fluctuations but can lag a change.', 'Cada previsión usa solo observaciones anteriores al día objetivo. Evaluamos el error absoluto medio en días reservados. Una ventana mayor reduce fluctuaciones, aunque puede reaccionar más tarde a un cambio.'),
    tags: ['forecast', 'moving average', 'MAE', 'time series'],
  },
  {
    id: 'linear', phase: 'ml', title: copy('Regressione lineare', 'Linear regression', 'Regresión lineal'), spatial: true,
    summary: copy('Allena una retta e guarda la discesa del gradiente sulla superficie dell’errore in 3D.', 'Fit a line and follow gradient descent across the 3D loss surface.', 'Ajusta una recta y sigue el descenso del gradiente en la superficie de error 3D.'),
    mission: copy('Prova un tasso basso, poi uno alto e confronta i primi passi. In 3D, ruota la superficie e segui la traiettoria dei pesi.', 'Try a small learning rate and a large one and compare the early steps. Rotate the 3D surface and follow the weights.', 'Prueba una tasa de aprendizaje baja y otra alta y compara los primeros pasos. Gira la superficie 3D y sigue la trayectoria de los pesos.'),
    insight: copy('Il modello usa y = mx + b. Ogni passo calcola quanto l’errore quadratico medio cambia al variare di m o b e aggiorna entrambi nella direzione opposta al gradiente.', 'The model uses y = mx + b. Each step computes how the mean squared error changes with m and b and moves both opposite the gradient.', 'El modelo usa y = mx + b. Cada paso calcula cómo cambia el error cuadrático medio con m y b, y mueve ambos en dirección opuesta al gradiente.'),
    tags: ['MSE', 'gradient descent', 'regression', '3D'],
  },
  {
    id: 'logistic', phase: 'ml', title: copy('Regressione logistica e ROC', 'Logistic regression and ROC', 'Regresión logística y ROC'),
    summary: copy('Addestra un classificatore e misura come la soglia cambia falsi positivi e falsi negativi.', 'Train a classifier and measure how its threshold changes false positives and false negatives.', 'Entrena un clasificador y mide cómo el umbral cambia falsos positivos y negativos.'),
    mission: copy('Allena il modello e sposta la soglia da 0,3 a 0,8. Osserva la stessa curva ROC e il nuovo punto operativo con la relativa matrice.', 'Train the model and move the threshold from 0.3 to 0.8. See the same ROC curve and the new operating point and confusion matrix.', 'Entrena el modelo y cambia el umbral de 0,3 a 0,8. Mira la misma curva ROC con el nuevo punto operativo y su matriz de confusión.'),
    insight: copy('La sigmoide trasforma un punteggio lineare in una stima tra zero e uno. La ROC raccoglie i tassi su tutte le soglie. La soglia seleziona un punto sulla curva, quindi cambia precision e recall ma non l’AUC del modello.', 'The sigmoid turns a linear score into an estimate between zero and one. ROC combines rates across all thresholds. The threshold selects one point, changing precision and recall while leaving model AUC fixed.', 'La sigmoide convierte una puntuación lineal en una estimación entre cero y uno. La ROC reúne tasas de todos los umbrales. El umbral elige un punto y cambia precision y recall sin cambiar el AUC.'),
    tags: ['classification', 'ROC', 'AUC', 'threshold', 'confusion matrix'],
  },
  {
    id: 'knn', phase: 'ml', title: copy('K-nearest neighbors', 'K-nearest neighbors', 'K vecinos más cercanos'),
    summary: copy('Sposta un punto e vedi come i suoi vicini decidono la classe.', 'Move a point and see how its neighbors vote on its class.', 'Mueve un punto y mira cómo votan sus vecinos sobre su clase.'),
    mission: copy('Seleziona un punto vicino al confine tra i colori. Prova k = 1 e k = 9 e confronta il voto e la forma delle regioni.', 'Select a point near the color boundary. Try k = 1 and k = 9 and compare the vote and region shapes.', 'Selecciona un punto cerca del límite entre colores. Prueba k = 1 y k = 9 y compara el voto y la forma de las regiones.'),
    insight: copy('Il classificatore ordina gli esempi per distanza euclidea e usa il voto dei k più vicini. Valori grandi di k rendono la frontiera più regolare. In dati reali, scale diverse cambiano il significato della distanza.', 'The classifier ranks examples by Euclidean distance and takes a vote among the k nearest. Larger k smooths the boundary. In real data, different feature scales change what distance means.', 'El clasificador ordena ejemplos por distancia euclídea y votan los k más cercanos. Un k mayor suaviza el límite. En datos reales, las escalas cambian el significado de la distancia.'),
    tags: ['KNN', 'classification', 'distance'],
  },
  {
    id: 'tree', phase: 'ml', title: copy('Albero decisionale', 'Decision tree', 'Árbol de decisión'),
    summary: copy('Costruisci un albero CART che sceglie le soglie in base alla riduzione dell’impurità di Gini.', 'Build a CART tree that selects splits by reduction in Gini impurity.', 'Construye un árbol CART que elige cortes por reducción de impureza de Gini.'),
    mission: copy('Aumenta la profondità un livello alla volta. Confronta l’accuratezza sui punti di addestramento e su quelli di test, poi leggi le regole nell’albero.', 'Increase depth one level at a time. Compare training and test accuracy, then read the rules in the tree.', 'Aumenta la profundidad nivel a nivel. Compara el acierto en entrenamiento y prueba y lee las reglas del árbol.'),
    insight: copy('A ogni nodo CART cerca una variabile e una soglia che separano meglio le classi. Più profondità può catturare relazioni complesse insieme al rumore specifico del set di addestramento.', 'At each node, CART looks for a feature and threshold that separate classes better. Deeper trees can capture more complex patterns along with training-set noise.', 'En cada nodo, CART busca una variable y un umbral que separen mejor las clases. Más profundidad puede capturar patrones complejos junto con el ruido del entrenamiento.'),
    tags: ['CART', 'Gini', 'overfitting', 'classification'],
  },
  {
    id: 'kmeans', phase: 'ml', title: copy('Clustering K-means', 'K-means clustering', 'Clustering K-means'), spatial: true,
    summary: copy('Assegna punti in 3D al centro più vicino e aggiorna i centroidi a ogni iterazione.', 'Assign points in 3D to the nearest center and update centroids with every iteration.', 'Asigna puntos 3D al centro más cercano y actualiza los centroides en cada iteración.'),
    mission: copy('Esegui con 2 e poi con 4 cluster. Ruota la scena e confronta l’inerzia, la posizione dei centri e la forma dei gruppi.', 'Run with 2 clusters and then with 4. Rotate the scene and compare inertia, center positions and cluster shapes.', 'Ejecuta con 2 grupos y luego con 4. Gira la escena y compara inercia, posiciones de los centros y formas de los grupos.'),
    insight: copy('K-means alterna assegnazione al centro più vicino e ricalcolo dei centri come media. L’inerzia misura la somma delle distanze al quadrato dai centri e di solito favorisce valori più alti di k.', 'K-means alternates assigning points to their nearest center and recalculating the centers as means. Inertia sums squared distances to centers and generally favors larger k.', 'K-means alterna asignación al centro más cercano y recálculo de los centros como medias. La inercia suma distancias cuadradas a los centros y suele favorecer valores de k mayores.'),
    tags: ['unsupervised', 'clustering', 'centroid', '3D'],
  },
  {
    id: 'pca', phase: 'ml', title: copy('PCA e riduzione dimensionale', 'PCA and dimensionality reduction', 'PCA y reducción de dimensionalidad'), spatial: true,
    summary: copy('Proietta una nuvola 3D su un piano o su una linea e misura quanta varianza conservi.', 'Project a 3D cloud onto a plane or a line and measure how much variance you retain.', 'Proyecta una nube 3D sobre un plano o una línea y mide cuánta varianza conservas.'),
    mission: copy('Passa da due componenti a una e ruota la scena. Guarda la posizione dei punti proiettati, la varianza conservata e come cambia l’errore di ricostruzione.', 'Go from two components to one and rotate the scene. Watch the projected points, retained variance and change in reconstruction error.', 'Pasa de dos componentes a una y gira la escena. Mira los puntos proyectados, la varianza conservada y el cambio en el error de reconstrucción.'),
    insight: copy('La PCA trova direzioni ortogonali di varianza decrescente nella matrice di covarianza. Proiettare sulle prime componenti comprime i dati. La varianza conservata descrive la geometria e può differire dall’utilità per una previsione.', 'PCA finds orthogonal directions of decreasing variance in the covariance matrix. Projecting on the first components compresses the data. Retained variance describes geometry and can differ from predictive usefulness.', 'PCA encuentra direcciones ortogonales de varianza decreciente en la covarianza. Proyectar sobre las primeras componentes comprime los datos. La varianza retenida describe la geometría y puede diferir de la utilidad predictiva.'),
    tags: ['principal component', 'covariance', 'projection', '3D'],
  },
  {
    id: 'xor', phase: 'deep-learning', title: copy('Rete neurale e backpropagation', 'Neural network and backpropagation', 'Red neuronal y retropropagación'),
    summary: copy('Addestra una piccola rete a riconoscere XOR e segui i pesi tra i neuroni.', 'Train a small network to recognize XOR and follow the weights between neurons.', 'Entrena una red pequeña para reconocer XOR y sigue los pesos entre neuronas.'),
    mission: copy('Esegui l’addestramento con uno e poi con quattro neuroni nascosti. Confronta le probabilità dei quattro input e la curva della loss.', 'Train with one hidden neuron and then four. Compare the probabilities for the four inputs and the loss curve.', 'Entrena con una neurona oculta y luego con cuatro. Compara las probabilidades de las cuatro entradas y la curva de pérdida.'),
    insight: copy('Il passaggio in avanti calcola una previsione. La backpropagation applica la regola della catena per ricavare i gradienti dei pesi. Lo strato nascosto con tanh permette di apprendere una frontiera non lineare.', 'The forward pass calculates a prediction. Backpropagation uses the chain rule to find weight gradients. The hidden tanh layer enables a nonlinear decision boundary.', 'La pasada hacia delante calcula una predicción. La retropropagación usa la regla de la cadena para hallar los gradientes. La capa oculta con tanh permite aprender un límite no lineal.'),
    tags: ['MLP', 'neural network', 'XOR', 'gradient', 'epochs'],
  },
  {
    id: 'rag', phase: 'generativa', title: copy('RAG e ricerca documentale', 'RAG and document retrieval', 'RAG y recuperación documental'),
    summary: copy('Indicizza un corpus, ordina i documenti con BM25 e costruisci una risposta con una citazione.', 'Index a corpus, rank documents with BM25 and build an answer with a citation.', 'Indexa un corpus, ordena documentos con BM25 y construye una respuesta con cita.'),
    mission: copy('Prova la domanda sulla conservazione, poi una domanda senza termini nel corpus. Quindi riscrivi la prima come sinonimi e confronta i punteggi.', 'Try the retention question, then try one with no overlapping terms. Rewrite the first using synonyms and compare the scores.', 'Prueba la pregunta de conservación y luego una sin términos coincidentes. Reescribe la primera con sinónimos y compara las puntuaciones.'),
    insight: copy('BM25 premia le parole rare della domanda presenti nel documento, con correzioni per frequenza e lunghezza. Il laboratorio estrae una frase dalla fonte indicizzata. Un sistema RAG può passare lo stesso contesto a un generatore.', 'BM25 rewards rare query terms present in a document, with adjustments for frequency and length. This lab extracts a sentence from the indexed source. A RAG system can pass the same context to a generator.', 'BM25 premia términos raros de la consulta presentes en el documento, con ajustes por frecuencia y longitud. El laboratorio extrae una frase de la fuente indexada. Un sistema RAG puede pasar ese contexto a un generador.'),
    tags: ['BM25', 'LLM', 'RAG', 'grounding', 'citations'],
  },
  {
    id: 'agents', phase: 'generativa', title: copy('Agenti e cicli di verifica', 'Agents and review loops', 'Agentes y ciclos de revisión'),
    summary: copy('Segui coordinatore, ricercatore e revisore mentre cercano una fonte che giustifichi la risposta.', 'Follow a coordinator, researcher and reviewer as they look for a source supporting an answer.', 'Sigue al coordinador, investigador y revisor mientras buscan una fuente que justifique la respuesta.'),
    mission: copy('Esegui con il caso documentato e poi con la richiesta fuori corpus. Imposta tre cicli e osserva dove termina ognuno dei due flussi.', 'Run the documented case, then the out-of-corpus request. Set three review rounds and see where each flow ends.', 'Ejecuta el caso documentado y luego la petición fuera del corpus. Configura tres rondas y observa dónde termina cada flujo.'),
    insight: copy('Il coordinatore formula il compito, il ricercatore cerca nel corpus e il revisore verifica che la fonte contenga i termini attesi. Il flusso termina con un’approvazione o esaurisce il numero di tentativi.', 'The coordinator defines the task, the researcher searches a local corpus and the reviewer checks the source for expected terms. The flow ends on approval or when the retry limit is reached.', 'El coordinador define la tarea, el investigador busca en un corpus local y el revisor comprueba los términos esperados. El flujo termina al aprobar o al agotar los intentos.'),
    tags: ['agent', 'workflow', 'review', 'LLM'],
  },
  {
    id: 'orchestration', phase: 'produzione', title: copy('Orchestrazione e retry', 'Orchestration and retries', 'Orquestación y reintentos'),
    summary: copy('Esegui un grafo di dipendenze e osserva cosa succede quando fallisce un job a monte.', 'Run a dependency graph and see what happens when an upstream job fails.', 'Ejecuta un grafo de dependencias y observa qué pasa al fallar una tarea anterior.'),
    mission: copy('Fai fallire la validazione alla prima esecuzione. Imposta zero retry, poi uno, e confronta quando pubblicazione e monitoraggio partono.', 'Make validation fail on its first attempt. Try zero retries, then one, and compare when publishing and monitoring start.', 'Haz que la validación falle en el primer intento. Prueba cero reintentos y luego uno, y compara cuándo empiezan publicación y monitorización.'),
    insight: copy('Un job è pronto quando tutte le sue dipendenze sono riuscite. Il DAG permette rami paralleli. Un retry è sicuro quando il job è idempotente, cioè ripeterlo produce lo stesso risultato utile.', 'A job becomes ready when all dependencies succeed. A DAG permits parallel branches. A retry is safe when a job is idempotent, meaning repetition yields the same useful result.', 'Una tarea está lista cuando todas sus dependencias tienen éxito. Un DAG admite ramas en paralelo. Un reintento es seguro cuando la tarea es idempotente, es decir, repetirla da el mismo resultado útil.'),
    tags: ['DAG', 'scheduler', 'retry', 'idempotency'],
  },
  {
    id: 'drift', phase: 'produzione', title: copy('Data drift e monitoraggio', 'Data drift and monitoring', 'Deriva de datos y monitorización'),
    summary: copy('Confronta la distribuzione di riferimento con il traffico recente e misura il PSI.', 'Compare a baseline distribution with recent traffic and measure PSI.', 'Compara una distribución base con tráfico reciente y mide el PSI.'),
    mission: copy('Alza lo spostamento della distribuzione e guarda la forma dell’istogramma prima e dopo l’avviso. Poi aumenta la soglia e confronta quando scatta.', 'Increase distribution shift and inspect the histogram before and after the alert. Raise the threshold and compare when it fires.', 'Aumenta el desplazamiento y observa el histograma antes y después del aviso. Sube el umbral y compara cuándo se activa.'),
    insight: copy('Il PSI aggrega la differenza relativa nelle frequenze per fascia. È un segnale di cambiamento negli input. Per valutare le prestazioni del modello, servono etichette recenti o una metrica legata al risultato reale.', 'PSI aggregates relative differences in frequencies across bins. It signals changes in inputs. Evaluating model performance requires recent labels or a metric tied to real outcomes.', 'El PSI agrega diferencias relativas de frecuencia por rango. Señala cambios en las entradas. Evaluar el rendimiento del modelo requiere etiquetas recientes o una métrica ligada a resultados reales.'),
    tags: ['MLOps', 'PSI', 'monitoring', 'observability', 'data drift'],
  },
] as const satisfies readonly Brief[];

export type Lab = typeof labs[number] & { spatial?: boolean };
export type LabId = Lab['id'];

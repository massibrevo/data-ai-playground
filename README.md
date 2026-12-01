# Data & AI Playground

Un laboratorio interattivo per imparare il **Data Full Stack**, dalla raccolta degli eventi al monitoraggio in produzione. Ogni esperimento propone una prova guidata, controlli per modificare i parametri e una spiegazione di ciò che si vede. L’interfaccia è disponibile in italiano, inglese e spagnolo.

An interactive, browser-based path from raw data to production. Switch between Italian, English and Spanish using the language selector.

## Avvio

Richiede Node.js 20.19+ nella serie 20, oppure 22.12 o successivo.

```sh
git clone https://github.com/massibrevo/data-ai-playground.git
cd data-ai-playground
npm ci
npm run dev
```

Apri l’indirizzo indicato da Vite. Per verificare o servire una build statica, usa `npm test`, `npm run build` e `npm run preview`. La build è in `dist/`.

## Percorso

| Fase | Esperimenti |
| --- | --- |
| Ingestione | [Streaming e code](src/labs/Engineering.tsx), partizionamento hash FNV-1a |
| Trasformazione | [Lakehouse](src/labs/Engineering.tsx) Bronze/Silver/Gold e qualità, join e modello a stella |
| SQL e storage | [SQLite nel browser](src/labs/Sql.tsx) con sei esempi modificabili, ricerca binaria e scansione |
| Analisi e BI | [Dashboard e funnel](src/labs/Analytics.tsx), esperimento A/B, media mobile e baseline |
| Machine Learning | [Regressione lineare e logistica](src/labs/ML.tsx), KNN, CART, K-means, PCA |
| Deep Learning | [Rete neurale per XOR](src/labs/Neural.tsx) con forward pass e backpropagation |
| AI generativa | [RAG con BM25](src/labs/GenAI.tsx) e citazioni, agenti con ciclo di verifica |
| Produzione | [Orchestrazione DAG](src/labs/Ops.tsx) con retry, rilevamento del data drift con PSI |

Le quattro viste 3D del percorso riguardano il lakehouse, la superficie MSE della regressione lineare, il clustering e la PCA. Usa il trascinamento oppure la tastiera per ruotare, i tasti `+` e `-` per lo zoom e `Home` per ricentrare. Il catalogo permette di cercare un algoritmo o filtrare i laboratori in 3D.

## Come funziona

- React e TypeScript gestiscono l’interfaccia. Le scene geometriche, i grafici e i diagrammi usano SVG.
- Le simulazioni usano dati sintetici e seed ripetibili. La lingua e i progressi sono conservati nel browser.
- SQLite WebAssembly esegue le query di lettura in un Web Worker su tabelle in memoria.
- Il laboratorio RAG usa ricerca lessicale e una risposta estrattiva. Il laboratorio agenti esegue un flusso deterministico su un corpus locale.
- I calcoli sono separati dalle viste in `src/labs/data-engine.ts`, `models.ts` e `systems.ts`. I test verificano dati, algoritmi e query d’esempio.

## Licenza

Il codice è distribuito con [licenza MIT](LICENSE).

import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { populateDatabase, type QueryResult } from './sql-data';

const maxRows = 100;
const stripTrivia = (sql: string) => sql.replace(/--[^\r\n]*|\/\*[\s\S]*?\*\//g, '').trim();

self.onmessage = async (event: MessageEvent<string>) => {
  const sql = event.data;
  if (typeof sql !== 'string' || sql.length > 6000 || !/^(SELECT|WITH)\b/i.test(stripTrivia(sql))) {
    self.postMessage({ code: 'read-only' });
    return;
  }
  const sqlite = await initSqlJs({ locateFile: () => wasmUrl }).catch(() => null);
  if (!sqlite) {
    self.postMessage({ code: 'engine' });
    return;
  }
  const database = new sqlite.Database();
  try {
    populateDatabase(database);
    const iterator = database.iterateStatements(sql);
    const first = iterator.next();
    if (first.done || stripTrivia(iterator.getRemainingSQL()).replace(/;/g, '').trim()) {
      if (!first.done) first.value.free();
      self.postMessage({ code: 'read-only' });
      return;
    }
    const statement = first.value;
    try {
      const result: QueryResult = { columns: statement.getColumnNames(), rows: [], truncated: false };
      if (!result.columns.length || result.columns.length > 32) {
        self.postMessage({ code: 'read-only' });
        return;
      }
      while (statement.step()) {
        if (result.rows.length === maxRows) {
          result.truncated = true;
          break;
        }
        result.rows.push(statement.get().map(value => value instanceof Uint8Array
          ? '[BLOB ' + value.length + ']'
          : typeof value === 'string' ? value.slice(0, 256) : value));
      }
      self.postMessage({ result });
    } finally {
      statement.free();
    }
  } catch (error) {
    self.postMessage({ code: 'query', detail: error instanceof Error ? error.message.slice(0, 500) : '' });
  } finally {
    database.close();
  }
};

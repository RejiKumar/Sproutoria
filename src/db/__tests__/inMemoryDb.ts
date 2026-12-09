import type { SqlDatabase, SqlRunResult, SqlValue } from '@/db/types';

interface Row {
  [column: string]: SqlValue;
}

interface OrderKey {
  column: string;
  desc: boolean;
}

interface Condition {
  column: string;
  value: SqlValue;
}

const RESERVED = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'INSERT',
  'INTO',
  'VALUES',
  'ON',
  'CONFLICT',
  'DO',
  'UPDATE',
  'SET',
  'DELETE',
  'PRAGMA',
  'ORDER',
  'BY',
  'LIMIT',
  'ASC',
  'DESC',
  'AND',
  'OR',
  'COUNT',
  'AS',
  'EXCLUDED',
]);

function tokenize(source: string): string[] {
  const tokens: string[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (char === "'") {
      const end = source.indexOf("'", index + 1);
      tokens.push(`"${source.slice(index + 1, end)}"`);
      index = end >= 0 ? end + 1 : source.length;
      continue;
    }
    if (char === ',') {
      tokens.push(',');
      index += 1;
      continue;
    }
    if (char === '(') {
      tokens.push('(');
      index += 1;
      continue;
    }
    if (char === ')') {
      tokens.push(')');
      index += 1;
      continue;
    }
    if (char === '=' || char === '.' || char === '*' || char === '?') {
      tokens.push(char);
      index += 1;
      continue;
    }
    if (/[0-9]/.test(char)) {
      let value = char;
      index += 1;
      while (index < source.length && /[0-9.]/.test(source[index])) {
        value += source[index];
        index += 1;
      }
      tokens.push(`#${value}`);
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      let word = char;
      index += 1;
      while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) {
        word += source[index];
        index += 1;
      }
      tokens.push(word);
      continue;
    }
    index += 1;
  }
  return tokens;
}

function isReserved(token: string | undefined, word: string): boolean {
  return token?.toUpperCase() === word;
}

function isWord(token: string | undefined): token is string {
  return (
    typeof token === 'string' &&
    token !== '?' &&
    !token.startsWith('#') &&
    !token.startsWith('"') &&
    token !== ',' &&
    token !== '(' &&
    token !== ')' &&
    token !== '=' &&
    token !== '.' &&
    token !== '*' &&
    !RESERVED.has(token.toUpperCase())
  );
}

class InMemoryEngine {
  private readonly tables = new Map<string, Row[]>();
  private readonly pragmas = new Map<string, SqlValue>();
  private nextRowId = 1;

  private rowsOf(table: string): Row[] {
    let rows = this.tables.get(table);
    if (!rows) {
      rows = [];
      this.tables.set(table, rows);
    }
    return rows;
  }

  async execAsync(_source: string): Promise<void> {
    return undefined;
  }

  async runAsync(source: string, params?: SqlValue[]): Promise<SqlRunResult> {
    const tokens = tokenize(source);
    const p = params ?? [];
    let slot = 0;
    const nextValue = (token: string | undefined): SqlValue => {
      if (token === '?') {
        return p[slot++] ?? null;
      }
      if (token?.startsWith('"') && token.endsWith('"')) {
        return token.slice(1, -1);
      }
      if (token?.startsWith('#')) {
        return Number(token.slice(1));
      }
      return null;
    };

    const keyword = tokens[0]?.toUpperCase();
    if (keyword === 'PRAGMA') {
      const pragma = tokens[1];
      if (pragma === 'user_version' && tokens[2] === '=') {
        this.pragmas.set('user_version', nextValue(tokens[3]));
        return { lastInsertRowId: 0, changes: 1 };
      }
      throw new Error('InMemoryDb: unsupported PRAGMA');
    }

    if (keyword === 'INSERT') {
      let i = 2; // after INSERT INTO
      const table = tokens[i];
      i += 1;
      while (tokens[i] !== '(') {
        i += 1;
      }
      i += 1;
      const columns: string[] = [];
      while (tokens[i] !== ')') {
        if (isWord(tokens[i])) {
          columns.push(tokens[i]);
        }
        i += 1;
      }
      i += 1;
      while (tokens[i] !== '(') {
        i += 1;
      }
      i += 1;
      const values: SqlValue[] = [];
      while (tokens[i] !== ')') {
        if (tokens[i] !== ',') {
          values.push(nextValue(tokens[i]));
        }
        i += 1;
      }
      i += 1;

      let conflictColumns: string[] = [];
      if (isReserved(tokens[i], 'ON')) {
        i += 1;
        if (!isReserved(tokens[i], 'CONFLICT')) {
          throw new Error('InMemoryDb: expected CONFLICT');
        }
        i += 1;
        while (tokens[i] !== '(') {
          i += 1;
        }
        i += 1;
        conflictColumns = [];
        while (tokens[i] !== ')') {
          if (isWord(tokens[i])) {
            conflictColumns.push(tokens[i]);
          }
          i += 1;
        }
        i += 1;
        if (!isReserved(tokens[i], 'DO')) {
          throw new Error('InMemoryDb: expected DO');
        }
        i += 1;
        if (!isReserved(tokens[i], 'UPDATE')) {
          throw new Error('InMemoryDb: expected UPDATE');
        }
        i += 1;
        if (!isReserved(tokens[i], 'SET')) {
          throw new Error('InMemoryDb: expected SET');
        }
        i += 1;
        const assignments: [string, SqlValue][] = [];
        while (tokens[i] !== undefined) {
          if (isWord(tokens[i])) {
            const target = tokens[i];
            i += 1;
            while (tokens[i] === '=' || isReserved(tokens[i], 'EXCLUDED') || tokens[i] === '.') {
              i += 1;
            }
            if (isWord(tokens[i])) {
              const sourceIndex = columns.indexOf(tokens[i]);
              assignments.push([target, sourceIndex >= 0 ? values[sourceIndex] : null]);
            }
            i += 1;
          }
          if (tokens[i] === ',') {
            i += 1;
          } else {
            i += 1;
          }
        }
        const rows = this.rowsOf(table);
        const existing = rows.find((row) =>
          conflictColumns.every((column) => {
            const keyIndex = columns.indexOf(column);
            return keyIndex >= 0 && row[column] === values[keyIndex];
          }),
        );
        if (existing) {
          for (const [target, value] of assignments) {
            existing[target] = value;
          }
          return { lastInsertRowId: 0, changes: 1 };
        }
      }

      const row: Row = {};
      columns.forEach((column, columnIndex) => {
        row[column] = values[columnIndex];
      });
      this.rowsOf(table).push(row);
      return { lastInsertRowId: this.nextRowId++, changes: 1 };
    }

    if (keyword === 'UPDATE') {
      const table = tokens[1];
      let i = 2;
      if (!isReserved(tokens[i], 'SET')) {
        throw new Error('InMemoryDb: expected SET');
      }
      i += 1;
      const assignments: [string, SqlValue][] = [];
      while (tokens[i] !== undefined && !isReserved(tokens[i], 'WHERE')) {
        if (isWord(tokens[i])) {
          const target = tokens[i];
          i += 1;
          while (tokens[i] === '=') {
            i += 1;
          }
          assignments.push([target, nextValue(tokens[i])]);
        }
        i += 1;
      }
      const rows = this.rowsOf(table);
      const { conditions } = this.parseWhere(tokens, i, nextValue);
      let changes = 0;
      for (const row of rows) {
        if (this.matches(row, conditions)) {
          for (const [target, value] of assignments) {
            row[target] = value;
          }
          changes += 1;
        }
      }
      return { lastInsertRowId: 0, changes };
    }

    if (keyword === 'DELETE') {
      const table = tokens[2];
      let i = 3;
      const rows = this.rowsOf(table);
      const { conditions } = this.parseWhere(tokens, i, nextValue);
      const remaining = rows.filter((row) => !this.matches(row, conditions));
      this.tables.set(table, remaining);
      return { lastInsertRowId: 0, changes: rows.length - remaining.length };
    }

    throw new Error(`InMemoryDb: unsupported statement "${keyword}"`);
  }

  private parseWhere(
    tokens: string[],
    start: number,
    nextValue: (token: string | undefined) => SqlValue,
  ): { conditions: Condition[]; cursor: number } {
    if (!isReserved(tokens[start], 'WHERE')) {
      return { conditions: [], cursor: start + 1 };
    }
    const conditions: Condition[] = [];
    let i = start + 1;
    while (
      tokens[i] !== undefined &&
      !isReserved(tokens[i], 'ORDER') &&
      !isReserved(tokens[i], 'LIMIT')
    ) {
      if (isWord(tokens[i])) {
        const column = tokens[i];
        i += 1;
        while (tokens[i] === '=') {
          i += 1;
        }
        conditions.push({ column, value: nextValue(tokens[i]) });
      }
      i += 1;
    }
    return { conditions, cursor: i };
  }

  private matches(row: Row, conditions: Condition[]): boolean {
    return conditions.every((condition) => row[condition.column] === condition.value);
  }

  async getFirstAsync<T>(source: string, params?: SqlValue[]): Promise<T | null> {
    const rows = await this.getAllAsync<T>(source, params);
    return (rows[0] ?? null) as T | null;
  }

  async getAllAsync<T>(source: string, params?: SqlValue[]): Promise<T[]> {
    const tokens = tokenize(source);
    const p = params ?? [];
    let slot = 0;
    const nextValue = (token: string | undefined): SqlValue => {
      if (token === '?') {
        return p[slot++] ?? null;
      }
      if (token?.startsWith('"') && token.endsWith('"')) {
        return token.slice(1, -1);
      }
      if (token?.startsWith('#')) {
        return Number(token.slice(1));
      }
      return null;
    };

    if (tokens[0]?.toUpperCase() === 'PRAGMA') {
      if (tokens[1] === 'user_version') {
        return [{ user_version: this.pragmas.get('user_version') ?? 0 }] as unknown as T[];
      }
      throw new Error('InMemoryDb: unsupported PRAGMA');
    }
    if (tokens[0]?.toUpperCase() !== 'SELECT') {
      throw new Error('InMemoryDb: expected SELECT');
    }

    let i = 1;
    let aggregateCount = false;
    let countAlias = 'count';
    let selectAll = false;
    const selectors: { source: string; alias?: string }[] = [];
    if (tokens[i] === '*') {
      selectAll = true;
      i += 1;
    } else if (isReserved(tokens[i], 'COUNT')) {
      aggregateCount = true;
      i += 1;
      while (tokens[i] !== undefined && !isReserved(tokens[i], 'FROM')) {
        if (isReserved(tokens[i], 'AS')) {
          i += 1;
          if (isWord(tokens[i])) {
            countAlias = tokens[i];
          }
        }
        i += 1;
      }
    } else {
      while (tokens[i] !== undefined && !isReserved(tokens[i], 'FROM')) {
        if (isWord(tokens[i])) {
          const sourceName = tokens[i];
          i += 1;
          let alias: string | undefined;
          if (isReserved(tokens[i], 'AS')) {
            i += 1;
            if (isWord(tokens[i])) {
              alias = tokens[i];
              i += 1;
            }
          } else if (isWord(tokens[i])) {
            alias = tokens[i];
            i += 1;
          }
          selectors.push({ source: sourceName, alias });
        } else if (tokens[i] === ',') {
          i += 1;
        } else {
          i += 1;
        }
      }
    }

    if (!isReserved(tokens[i], 'FROM')) {
      throw new Error('InMemoryDb: expected FROM');
    }
    i += 1;
    const table = tokens[i];
    i += 1;
    const { conditions, cursor: whereCursor } = this.parseWhere(tokens, i, nextValue);

    const orderKeys: OrderKey[] = [];
    let limit: number | undefined;
    let cursor = whereCursor;
    if (isReserved(tokens[cursor], 'ORDER')) {
      cursor += 1;
      if (!isReserved(tokens[cursor], 'BY')) {
        throw new Error('InMemoryDb: expected BY');
      }
      cursor += 1;
      while (tokens[cursor] !== undefined && !isReserved(tokens[cursor], 'LIMIT')) {
        if (isWord(tokens[cursor])) {
          const column = tokens[cursor];
          cursor += 1;
          const desc = isReserved(tokens[cursor], 'DESC');
          if (desc || isReserved(tokens[cursor], 'ASC')) {
            cursor += 1;
          }
          orderKeys.push({ column, desc });
        } else {
          cursor += 1;
        }
      }
    }
    if (isReserved(tokens[cursor], 'LIMIT')) {
      cursor += 1;
      limit = Number(nextValue(tokens[cursor]));
    }

    let rows = this.rowsOf(table).filter((row) => this.matches(row, conditions));
    for (const key of orderKeys.slice().reverse()) {
      rows.sort((a, b) => {
        const left = Number(a[key.column]);
        const right = Number(b[key.column]);
        if (left < right) {
          return key.desc ? 1 : -1;
        }
        if (left > right) {
          return key.desc ? -1 : 1;
        }
        return 0;
      });
    }
    if (limit !== undefined) {
      rows = rows.slice(0, limit);
    }
    if (aggregateCount) {
      return [{ [countAlias]: rows.length }] as unknown as T[];
    }
    if (selectAll) {
      return rows as unknown as T[];
    }
    return rows.map((row) => {
      const projected: Record<string, SqlValue> = {};
      for (const selector of selectors) {
        projected[selector.alias ?? selector.source] = row[selector.source] ?? null;
      }
      return projected as unknown as T;
    });
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    await task();
  }
}

/**
 * An in-memory stand-in for the SqlDatabase contract used by repository and
 * migration unit tests. It executes the exact statements the repositories emit
 * (basic SELECT/WHERE/ORDER/LIMIT, INSERT ... ON CONFLICT, UPDATE, DELETE and
 * PRAGMA user_version) against plain JS rows, so the data layer is tested
 * against real query semantics without a native SQLite engine.
 */
export async function makeInMemoryDb(): Promise<SqlDatabase> {
  const engine = new InMemoryEngine();
  return {
    execAsync: (source) => engine.execAsync(source),
    runAsync: (source, params) => engine.runAsync(source, params),
    getFirstAsync: (source, params) => engine.getFirstAsync(source, params),
    getAllAsync: (source, params) => engine.getAllAsync(source, params),
    withTransactionAsync: (task) => engine.withTransactionAsync(task),
  };
}

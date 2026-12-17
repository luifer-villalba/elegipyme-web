/** Un D1 de mentira sobre node:sqlite, con las migraciones reales aplicadas. Solo para pruebas. */
import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { BaseD1, Sentencia } from '../../src/lib/alta/tipos'

class SentenciaSqlite implements Sentencia {
  constructor(
    private db: DatabaseSync,
    private sql: string,
    private valores: SQLInputValue[] = []
  ) {}
  bind(...valores: unknown[]): Sentencia {
    return new SentenciaSqlite(this.db, this.sql, valores as SQLInputValue[])
  }
  async first<T>(): Promise<T | null> {
    return ((this.db.prepare(this.sql).get(...this.valores) as T | undefined) ?? null) as T | null
  }
  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.valores) as T[] }
  }
  async run(): Promise<unknown> {
    return this.db.prepare(this.sql).run(...this.valores)
  }
}

export function crearD1(): BaseD1 & { sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON')
  for (const m of readdirSync('migrations').sort()) sqlite.exec(readFileSync(`migrations/${m}`, 'utf8'))
  return {
    sqlite,
    prepare: (sql) => new SentenciaSqlite(sqlite, sql),
    async batch(sentencias) {
      sqlite.exec('BEGIN')
      try {
        const r = []
        for (const s of sentencias) r.push(await s.run())
        sqlite.exec('COMMIT')
        return r
      } catch (e) {
        sqlite.exec('ROLLBACK')
        throw e
      }
    }
  }
}

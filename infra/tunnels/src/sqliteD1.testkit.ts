import * as NodeSqlite from "node:sqlite";

/** The part of D1 the service uses, on the same database engine. */
export function sqliteD1(migration: string): D1Database {
  const sqlite = new NodeSqlite.DatabaseSync(":memory:");
  sqlite.exec(migration);
  const prepare = (sql: string) => ({
    bind: (...values: ReadonlyArray<NodeSqlite.SQLInputValue>) => ({
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
    }),
  });
  return { prepare } as unknown as D1Database;
}

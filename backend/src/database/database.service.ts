import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import oracledb from 'oracledb';

// Return rows as plain JS objects ({ COLUMN_NAME: value }) instead of arrays
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: oracledb.Pool | null = null;

  async onModuleInit(): Promise<void> {
    const user = process.env.DB_USER || 'cargotrack';
    const password = process.env.DB_PASSWORD || 'cargotrack';
    const connectString = process.env.DB_CONNECT_STRING || 'localhost:1521/FREEPDB1';

    this.pool = await oracledb.createPool({
      user,
      password,
      connectString,
      poolMin: 0,
      poolMax: 10,
      poolIncrement: 1,
    });

    this.logger.log(`Oracle connection pool created (${connectString})`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.close(0);
      this.pool = null;
      this.logger.log('Oracle connection pool closed');
    }
  }

  private getPool(): oracledb.Pool {
    if (!this.pool) {
      throw new Error('Database connection pool is not initialized');
    }
    return this.pool;
  }

  /**
   * Execute a single SQL statement with autoCommit enabled by default.
   * Always releases the connection back to the pool in finally.
   */
  async execute<T = Record<string, any>>(
    sql: string,
    binds: oracledb.BindParameters = {},
    options: oracledb.ExecuteOptions = {},
  ): Promise<oracledb.Result<T>> {
    const conn = await this.getPool().getConnection();
    try {
      return await conn.execute<T>(sql, binds, {
        autoCommit: true,
        ...options,
      });
    } finally {
      await conn.close();
    }
  }

  /**
   * Execute multiple statements in a single database transaction.
   * Commits if work succeeds, rolls back on any error, and always closes the connection.
   */
  async withTransaction<T>(
    work: (conn: oracledb.Connection) => Promise<T>,
  ): Promise<T> {
    const conn = await this.getPool().getConnection();
    try {
      const result = await work(conn);
      await conn.commit();
      return result;
    } catch (err) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        this.logger.error('Rollback failed', rollbackErr);
      }
      throw err;
    } finally {
      await conn.close();
    }
  }
}

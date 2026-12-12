import { Injectable } from '@nestjs/common';
import oracledb from 'oracledb';
import { DatabaseService } from '../database/database.service';
import { UserRole } from '../common/constants';

export interface AuthUserRecord {
  id: number;
  email: string;
  passwordHash: string;
  role: UserRole;
  branchId: number | null;
}

export interface RegisterCustomerInput {
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
}

@Injectable()
export class AuthRepository {
  constructor(private readonly db: DatabaseService) {}

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    // DQL – look up a user account by email for login authentication
    const result = await this.db.execute<{
      USER_ID: number;
      EMAIL: string;
      PASSWORD_HASH: string;
      USER_ROLE: UserRole;
      BRANCH_ID: number | null;
    }>(
      `SELECT user_id, email, password_hash, user_role, branch_id
       FROM app_user
       WHERE LOWER(email) = LOWER(:email)`,
      { email },
    );

    const row = result.rows?.[0];
    if (!row) {
      return null;
    }

    return {
      id: row.USER_ID,
      email: row.EMAIL,
      passwordHash: row.PASSWORD_HASH,
      role: row.USER_ROLE,
      branchId: row.BRANCH_ID ?? null,
    };
  }

  async createCustomerAccount(
    input: RegisterCustomerInput,
  ): Promise<{ userId: number; customerId: number }> {
    return this.db.withTransaction(async (conn) => {
      // DML – insert the new CUSTOMER login account into APP_USER and return generated user_id
      const userResult = await conn.execute(
        `INSERT INTO app_user (user_id, email, password_hash, user_role, branch_id)
         VALUES (seq_app_user.NEXTVAL, :email, :passwordHash, 'CUSTOMER', NULL)
         RETURNING user_id INTO :userId`,
        {
          email: input.email,
          passwordHash: input.passwordHash,
          userId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
      );

      const userId = (userResult.outBinds as { userId: number[] }).userId[0];

      // DML – insert the matching customer profile row into CUSTOMER linked to user_id
      const customerResult = await conn.execute(
        `INSERT INTO customer (customer_id, user_id, full_name, phone, address, city)
         VALUES (seq_customer.NEXTVAL, :userId, :fullName, :phone, :address, :city)
         RETURNING customer_id INTO :customerId`,
        {
          userId,
          fullName: input.fullName,
          phone: input.phone,
          address: input.address,
          city: input.city,
          customerId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
      );

      const customerId = (customerResult.outBinds as { customerId: number[] }).customerId[0];

      return { userId, customerId };
    });
  }
}

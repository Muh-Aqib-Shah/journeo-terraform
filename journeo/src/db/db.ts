import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASS,
  database: process.env.MYSQL_NAME,
  ssl: process.env.MYSQL_TLS === 'rds' ? 'Amazon RDS' : undefined,
  waitForConnections: true,
  connectionLimit: 10,
});

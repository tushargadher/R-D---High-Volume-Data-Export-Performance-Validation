import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
    host: 'localhost',
    user: 'postgres',
    password: 'root',
    database: 'record',
    port: 5432,
    max: 20,               // important for performance
    idleTimeoutMillis: 30000,
});

export default pool;

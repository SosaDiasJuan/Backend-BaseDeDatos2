import express from 'express';
import pool from './database/connection.js';

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        mensaje: "API Mundial 2026 funcionando"
    });
});

app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT 1 AS resultado");

        res.json({
            mensaje: "Conexion a MySQL funca",
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "falla MySQL",
            error: error.message
        });
    }
});

export default app;
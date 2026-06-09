const express = require("express");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        mensaje: "API Mundial 2026 funcionando"
    });
});

module.exports = app;
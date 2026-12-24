
const express = require("express");
const fs = require("fs");

const app = express();
app.set("trust proxy", 1);

const visits = "visits.json";

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="pl">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Strona informacyjna</title>
      <style>
        body {
          background: #101827;
          color: white;
          font-family: Arial;
          text-align: center;
          padding: 80px 20px;
        }
        .card {
          background: #1e293b;
          padding: 30px;
          border-radius: 15px;
          max-width: 420px;
          margin: auto;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Witaj!</h2>
        <p>Ta strona automatycznie rejestruje
        publiczny adres IP odwiedzającego.</p>
        <p>Wejście oznacza, że wiesz o rejestrowaniu
        tego adresu.</p>
        <p>Możesz zamknąć tę stronę.</p>
      </div>
      <script>
        fetch("/visit", { method: "POST" });
      </script>
    </body>
    </html>
  `);
});

app.post("/visit", (req, res) => {
  const ip = req.ip;
  const entry = {
    ip,
    date: new Date().toISOString()
  };

  let data = [];
  if (fs.existsSync(visits)) {
    data = JSON.parse(fs.readFileSync(visits, "utf8"));
  }

  data.push(entry);
  fs.writeFileSync(visits, JSON.stringify(data, null, 2));

  res.json({ success: true });
});


app.get("/panel", (req, res) => {
  const auth = req.headers.authorization;

  const username = process.env.PANEL_USER;
  const password = process.env.PANEL_PASSWORD;

  if (!username || !password) {
    return res.status(500).send(
      "Brak konfiguracji logowania na serwerze."
    );
  }

  const expected = "Basic " +
    Buffer.from(username + ":" + password).toString("base64");

  if (auth !== expected) {
    res.set("WWW-Authenticate", 'Basic realm="Panel"');
    return res.status(401).send("Nieprawidłowy login lub hasło.");
  }

  let data = [];

  if (fs.existsSync(visits)) {
    data = JSON.parse(fs.readFileSync(visits, "utf8"));
  }

  res.send("<h1>Historia odwiedzin</h1>" +
    data.reverse().map(v =>
      `<p>IP: ${v.ip} | Data: ${v.date}</p>`
    ).join(""));
});

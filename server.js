
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

app.set("trust proxy", 1);

const visits = path.join(__dirname, "visits.json");

app.use(express.json());

// Strona główna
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
        button {
          padding: 12px 20px;
          border: 0;
          border-radius: 8px;
          cursor: pointer;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Witaj!</h2>
        <p>Ta strona rejestruje Twój publiczny adres IP.</p>
        <p>Jeśli chcesz go udostępnić, kliknij poniżej.</p>
        <button onclick="shareIP()">Udostępnij IP</button>
        <p id="status"></p>
      </div>

      <script>
        async function shareIP() {
          const status = document.getElementById("status");
          status.textContent = "Zapisywanie...";

          try {
            const response = await fetch("/visit", {
              method: "POST"
            });

            if (!response.ok) throw new Error();

            status.textContent = "Adres IP został udostępniony.";
          } catch {
            status.textContent = "Nie udało się zapisać odwiedzin.";
          }
        }
      </script>
    </body>
    </html>
  `);
});

// Odczyt i zapis odwiedzin
app.post("/visit", (req, res) => {
  try {
    const ip = req.ip;

    let data = [];

    if (fs.existsSync(visits)) {
      data = JSON.parse(fs.readFileSync(visits, "utf8"));
      if (!Array.isArray(data)) data = [];
    }

    data.push({
      ip,
      date: new Date().toISOString()
    });

    fs.writeFileSync(visits, JSON.stringify(data, null, 2));

    res.json({ success: true });
  } catch (error) {
    console.error("Błąd zapisu:", error);
    res.status(500).json({ success: false });
  }
});

// Panel administratora
app.get("/panel", (req, res) => {
  const username = process.env.PANEL_USER;
  const password = process.env.PANEL_PASSWORD;
  const auth = req.headers.authorization;

  if (!username || !password) {
    return res.status(500).send(
      "Brak konfiguracji logowania w Render."
    );
  }

  const expected = "Basic " +
    Buffer.from(username + ":" + password).toString("base64");

  if (auth !== expected) {
    res.set("WWW-Authenticate", 'Basic realm="Panel"');
    return res.status(401).send("Nieprawidłowy login lub hasło.");
  }

  try {
    let data = [];

    if (fs.existsSync(visits)) {
      data = JSON.parse(fs.readFileSync(visits, "utf8"));
    }

    const rows = data.slice().reverse().map(v => {
      const safeIP = String(v.ip).replace(/[&<>"']/g, "");
      const safeDate = String(v.date).replace(/[&<>"']/g, "");

      return `<p>IP: ${safeIP} | Data: ${safeDate}</p>`;
    }).join("");

    res.send(`
      <!DOCTYPE html>
      <html lang="pl">
      <head><meta charset="UTF-8"><title>Panel</title></head>
      <body>
        <h1>Historia udostępnionych adresów IP</h1>
        ${rows || "<p>Brak odwiedzin.</p>"}
      </body>
      </html>
    `);
  } catch (error) {
    console.error("Błąd panelu:", error);
    res.status(500).send("Błąd odczytu historii.");
  }
});

// Uruchomienie serwera
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("Serwer działa na porcie " + PORT);
});

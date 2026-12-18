const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(__dirname));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api', (req, res) => {
  res.send('EA COUTURE Serveur OK - Cle Gemini presente: ' + (GEMINI_API_KEY ? 'OUI' : 'NON - MANQUANTE'));
});

app.post('/analyser-photo', async (req, res) => {
  try {
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: "CLE GEMINI MANQUANTE sur Render. Va dans Environment et ajoute GEMINI_API_KEY" });
    }

    const { photoBase64, idee, poitrine, taille, hanches, longueur } = req.body;

    const prompt = `
    Tu es le meilleur couturier africain, expert en pagne, wax, bazin, kente, dentelle.
    Idee du client : "${idee || 'Robe sirene pagne dos ouvert'}"
    Mesures : Poitrine ${poitrine || 98}cm, Taille ${taille || 82}cm, Hanches ${hanches || 105}cm, Longueur ${longueur || 150}cm.
    Renvoie UNIQUEMENT du JSON valide, sans texte autour, comme ca :
    {
      "nom_modele": "Nom du modele",
      "description": "Description courte en francais",
      "tissu_conseille": "Wax + dentelle",
      "metrage_tissu": "2.5 metres",
      "pieces_a_couper": [
        {"nom": "Devant", "longueur_cm": 150, "largeur_cm": 50, "instructions": "Couper 1 fois, marge 2cm incluse"},
        {"nom": "Dos", "longueur_cm": 150, "largeur_cm": 48, "instructions": "Couper 1 fois"},
        {"nom": "Manche", "longueur_cm": 60, "largeur_cm": 45, "instructions": "Couper 2 fois"}
      ]
    }
    Ajoute toujours 2cm de marge de couture.
    `;

    const parts = [{ text: prompt }];
    if (photoBase64) {
      parts.push({ inline_data: { mime_type: "image/jpeg", data: photoBase64 } });
    }

    // NOUVEAUX MODELES 2026 POUR LES NOUVEAUX COMPTES - 3.5 en premier
    const modeles = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3-flash", "gemini-2.5-flash"];
    let derniereErreur = "";

    for (const modele of modeles) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent?key=${GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }] })
        });

        const data = await response.json();

        if (data.error) {
          derniereErreur = data.error.message || JSON.stringify(data.error);
          console.log("Modele " + modele + " erreur: " + derniereErreur);
          continue;
        }

        let texte = data.candidates[0].content.parts[0].text;
        texte = texte.replace(/```json|```/g, '').trim();
        const jsonPropre = JSON.parse(texte);
        return res.json(jsonPropre);

      } catch (e) {
        derniereErreur = e.message;
        console.log("Erreur modele " + modele + ": " + e.message);
      }
    }

    res.status(500).json({ error: "Gemini a refuse: " + derniereErreur });

  } catch (e) {
    console.log(e);
    res.status(500).json({ error: "Erreur serveur: " + e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('EA COUTURE sur port ' + PORT));

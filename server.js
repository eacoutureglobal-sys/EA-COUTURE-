const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(__dirname));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Page d'accueil = notre design index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Pour tester que le serveur marche
app.get('/api', (req, res) => {
  res.send('EA COUTURE Serveur OK - Pret pour Gemini');
});

app.post('/analyser-photo', async (req, res) => {
  try {
    const { photoBase64, idee, poitrine, taille, hanches, longueur } = req.body;

    const prompt = `
    Tu es le meilleur couturier africain, expert en pagne, wax, bazin, kente, dentelle.
    Tu connais parfaitement : Grand Boubou Royal, Robe Sirène Pagne Dos Ouvert, Kaba Ngondo, Robe Boule Pagne, Veste Sénégalaise, Agbada, Kaftan, Ensemble Famille Matching.

    Mission : Analyser la photo si il y en a une, sinon créer un modèle à partir de cette idée : "${idee || 'Modèle africain élégant'}"

    Client : Poitrine ${poitrine || 98}cm, Taille ${taille || 82}cm, Hanches ${hanches || 105}cm, Longueur ${longueur || 150}cm.

    Renvoie UNIQUEMENT du JSON valide, sans texte autour, comme ça :
    {
      "nom_modele": "Nom du modèle",
      "description": "Description courte en français",
      "tissu_conseille": "Wax + dentelle",
      "metrage_tissu": "2.5 mètres",
      "pieces_a_couper": [
        {"nom": "Devant", "longueur_cm": 150, "largeur_cm": 50, "instructions": "Couper 1 fois, marge 2cm incluse"},
        {"nom": "Dos", "longueur_cm": 150, "largeur_cm": 48, "instructions": "Couper 1 fois, dos ouvert en V"},
        {"nom": "Manche", "longueur_cm": 60, "largeur_cm": 45, "instructions": "Couper 2 fois"}
      ]
    }
    Ajoute toujours 2cm de marge de couture dans tes calculs.
    `;

    const parts = [{ text: prompt }];
    if (photoBase64) {
      parts.push({ inline_data: { mime_type: "image/jpeg", data: photoBase64 } });
    }

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });

    const data = await response.json();
    let texte = data.candidates[0].content.parts[0].text;
    texte = texte.replace(/```json|```/g, '').trim();
    const jsonPropre = JSON.parse(texte);
    res.json(jsonPropre);

  } catch (e) {
    console.log(e);
    res.status(500).json({ error: "Erreur Gemini", details: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('EA COUTURE sur port ' + PORT));

require("dotenv").config();
const express = require("express");
const connectDb = require("./config/db");
const mongoose = require("mongoose");
const app = express();
const PORT = 3000;
app.use(express.json());
const salleSchema = new mongoose.Schema({
    nom: { type: String, required: true },
    capacite: { type: Number, required: true, min: 1 }
});
const reservationSchema = new mongoose.Schema({
    salleId: { type: mongoose.Schema.Types.ObjectId, ref: "Salle", required: true },
    reservePar: { type: String, required: true },
    debut: { type: Date, required: true },
    fin: { type: Date, required: true }
});
const Salle = mongoose.model("Salle", salleSchema, "salles");
const Reservation = mongoose.model("Reservation", reservationSchema, "reservations");
const Password = "5000";
function authentification(req, res, next) {
    if (req.headers["password"] !== Password)
        return res.status(403).json({ message: "Accès interdit" });
    next();
}
async function _getReservations(salleId) {
    if (salleId) return await Reservation.find({ salleId });
    return await Reservation.find();
}
async function getReservations(req, res) {
    try {
        const reservations = await _getReservations(req.query.salleId);
        res.status(200).json(reservations);
    } catch (err) {
        res.status(500).json({ message: "Erreur serveur" });
    }
}
async function _getReservation(id) {
    return await Reservation.findById(id);
}
async function getReservation(req, res) {
    try {
        const reservation = await _getReservation(req.params.id);
        if (!reservation) return res.status(404).json({ message: "Réservation introuvable" });
        res.status(200).json(reservation);
    } catch (err) {
        res.status(500).json({ message: "Erreur serveur" });
    }
}
async function _addReservation(salleId, reservePar, debut, fin) {
    return await Reservation.create({ salleId, reservePar, debut, fin });
}
async function addReservation(req, res) {
    try {
        const { salleId, reservePar, debut, fin } = req.body;
        if (!salleId) return res.status(400).json({ message: "Identifiant de salle obligatoire" });
        if (!reservePar) return res.status(400).json({ message: "Nom obligatoire" });
        if (!debut) return res.status(400).json({ message: "Date de début obligatoire" });
        if (!fin) return res.status(400).json({ message: "Date de fin obligatoire" });
        if (!(new Date(debut) < new Date(fin)))
            return res.status(400).json({ message: "Dates invalides" });
        const salle = await Salle.findById(salleId);
        if (!salle) return res.status(404).json({ message: "Salle introuvable" });
        const conflit = await Reservation.findOne({
            salleId,
            debut: { $lt: new Date(fin) },
            fin: { $gt: new Date(debut) }
        });
        if (conflit) return res.status(409).json({ message: "Salle indisponible" });
        const reservation = await _addReservation(salleId, reservePar, debut, fin);
        res.status(201).json(reservation);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de l'ajout" });
    }
}
async function _patchReservation(id, reservePar, debut, fin) {
    const reservation = await Reservation.findById(id);
    if (!reservation) return null;
    if (reservePar !== undefined) reservation.reservePar = reservePar;
    if (debut !== undefined) reservation.debut = debut;
    if (fin !== undefined) reservation.fin = fin;
    if (!(reservation.debut < reservation.fin))
        throw new Error("Dates invalides");
    const conflit = await Reservation.findOne({
        _id: { $ne: id },
        salleId: reservation.salleId,
        debut: { $lt: reservation.fin },
        fin: { $gt: reservation.debut }
    });
    if (conflit) throw new Error("Salle indisponible");
    return await reservation.save();
}
async function patchReservation(req, res) {
    try {
        const { reservePar, debut, fin } = req.body;
        const reservation = await _patchReservation(req.params.id, reservePar, debut, fin);
        if (!reservation) return res.status(404).json({ message: "Réservation introuvable" });
        res.status(200).json(reservation);
    } catch (err) {
        if (err.message === "Salle indisponible")
            return res.status(409).json({ message: err.message });
        if (err.message === "Dates invalides")
            return res.status(400).json({ message: err.message });
        res.status(500).json({ message: "Erreur serveur" });
    }
}
async function _deleteReservation(id) {
    return await Reservation.findByIdAndDelete(id);
}
async function deleteReservation(req, res) {
    try {
        const reservation = await _deleteReservation(req.params.id);
        if (!reservation) return res.status(404).json({ message: "Réservation introuvable" });
        res.status(200).json(reservation);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de la suppression" });
    }
}
async function _getSalles() {
    return await Salle.find();
}
async function getSalles(req, res) {
    try {
        const salles = await _getSalles();
        res.status(200).json(salles);
    } catch (err) {
        res.status(500).json({ message: "Erreur serveur" });
    }
}
async function _getSalle(id) {
    return await Salle.findById(id);
}
async function getSalle(req, res) {
    try {
        const salle = await _getSalle(req.params.id);
        if (!salle) return res.status(404).json({ message: "Salle introuvable" });
        res.status(200).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur serveur" });
    }
}
async function _addSalle(nom, capacite) {
    return await Salle.create({ nom, capacite });
}
async function addSalle(req, res) {
    try {
        const { nom, capacite } = req.body;
        if (typeof nom !== "string") return res.status(400).json({ message: "Nom invalide" });
        if (!nom.trim()) return res.status(400).json({ message: "Nom obligatoire" });
        if (!Number.isInteger(capacite)) return res.status(400).json({ message: "Capacité invalide" });
        if (capacite < 1) return res.status(400).json({ message: "Capacité insuffisante" });
        const salle = await _addSalle(nom, capacite);
        res.status(201).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de l'ajout" });
    }
}
async function _patchSalle(id, nom, capacite) {
    const salle = await Salle.findById(id);
    if (!salle) return null;
    if (nom !== undefined) salle.nom = nom;
    if (capacite !== undefined) salle.capacite = capacite;
    return await salle.save();
}
async function patchSalle(req, res) {
    try {
        const { nom, capacite } = req.body;
        if (nom !== undefined) {
            if (typeof nom !== "string") return res.status(400).json({ message: "Nom invalide" });
            if (!nom.trim()) return res.status(400).json({ message: "Nom obligatoire" });
        }
        if (capacite !== undefined) {
            if (!Number.isInteger(capacite)) return res.status(400).json({ message: "Capacité invalide" });
            if (capacite < 1) return res.status(400).json({ message: "Capacité insuffisante" });
        }
        const salle = await _patchSalle(req.params.id, nom, capacite);
        if (!salle) return res.status(404).json({ message: "Salle introuvable" });
        res.status(200).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de la modification" });
    }
}
async function _deleteSalle(id) {
    return await Salle.findByIdAndDelete(id);
}
async function deleteSalle(req, res) {
    try {
        const id = req.params.id;
        const reservation = await Reservation.findOne({ salleId: id });
        if (reservation) return res.status(409).json({ message: "Cette salle possède des réservations" });
        const salle = await _deleteSalle(id);
        if (!salle) return res.status(404).json({ message: "Salle introuvable" });
        res.status(200).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de la suppression" });
    }
}
app.get("/reservations", authentification, getReservations);
app.get("/reservations/:id", authentification, getReservation);
app.post("/reservations", authentification, addReservation);
app.patch("/reservations/:id", authentification, patchReservation);
app.delete("/reservations/:id", authentification, deleteReservation);
app.get("/salles", authentification, getSalles);
app.get("/salles/:id", authentification, getSalle);
app.post("/salles", authentification, addSalle);
app.patch("/salles/:id", authentification, patchSalle);
app.delete("/salles/:id", authentification, deleteSalle);
connectDb()
    .then(() => app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`)))
    .catch(err => console.error(err));
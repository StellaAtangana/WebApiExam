require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const connectDb = require("./config/db");
const app = express();
const PORT = 3000;
app.use(express.json());
const salleSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 2147483647, validate: Number.isInteger }
});
const reservationSchema = new mongoose.Schema({
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Salle", required: true },
    reservedBy: { type: String, required: true, trim: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true }
});
const Salle = mongoose.model("Salle", salleSchema, "rooms");
const Reservation = mongoose.model("Reservation", reservationSchema, "reservations");

async function _addSalle(name, capacity) {
    return await Salle.create({ name, capacity });
}
async function addSalle(req, res) {
    try {
        const { name, capacity } = req.body;
        if (typeof name !== "string")
            return res.status(400).json({ message: "Nom invalide" });
        if (!name.trim())
            return res.status(400).json({ message: "Nom obligatoire" });
        if (!Number.isInteger(capacity))
            return res.status(400).json({ message: "Capacité entière obligatoire" });
        if (capacity < 1)
            return res.status(400).json({ message: "Capacité strictement positive obligatoire" });
        if (capacity > 2147483647)
            return res.status(400).json({ message: "Capacité trop élevée" });
        const salle = await _addSalle(name, capacity);
        res.status(201).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur lors de la création" });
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
        if (!mongoose.isObjectIdOrHexString(req.params.id))
            return res.status(400).json({ message: "Identifiant invalide" });
        const salle = await _getSalle(req.params.id);
        if (!salle)
            return res.status(404).json({ message: "Salle introuvable" });
        res.status(200).json(salle);
    } catch (err) {
        res.status(500).json({ message: "Erreur serveur" });
    }
}
function erreur(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
}
function verifierDates(start, end) {
    if (typeof start !== "string")
        throw erreur(400, "Date de début invalide");
    if (typeof end !== "string")
        throw erreur(400, "Date de fin invalide");
    if (!start.endsWith("Z"))
        throw erreur(400, "Date de début UTC obligatoire");
    if (!end.endsWith("Z"))
        throw erreur(400, "Date de fin UTC obligatoire");
    if (!(new Date(start) < new Date(end)))
        throw erreur(400, "Dates invalides");
}
async function _checkAvailability(roomId, start, end) {
    if (!mongoose.isObjectIdOrHexString(roomId))
        throw erreur(400, "Identifiant invalide");
    verifierDates(start, end);
    const salle = await _getSalle(roomId);
    if (!salle)
        throw erreur(404, "Salle introuvable");
    const conflit = await Reservation.findOne({
        roomId,
        start: { $lt: new Date(end) },
        end: { $gt: new Date(start) }
    });
    return !conflit;
}
async function _addReservation(roomId, reservedBy, start, end) {
    if (typeof reservedBy !== "string")
        throw erreur(400, "Demandeur invalide");
    if (!reservedBy.trim())
        throw erreur(400, "Demandeur obligatoire");
    const disponible = await _checkAvailability(roomId, start, end);
    if (!disponible)
        throw erreur(409, "Créneau déjà occupé");
    return await Reservation.create({ roomId, reservedBy, start, end });
}
async function addReservation(req, res) {
    try {
        const { roomId, reservedBy, start, end } = req.body;
        const reservation = await _addReservation(roomId, reservedBy, start, end);
        res.status(201).json(reservation);
    } catch (err) {
        res.status(err.status ?? 500).json({
            message: err.status ? err.message : "Erreur serveur"
        });
    }
}
async function _getReservations(roomId) {
    if (roomId !== undefined) {
        if (!mongoose.isObjectIdOrHexString(roomId))
            throw erreur(400, "Identifiant invalide");
        return await Reservation.find({ roomId });
    }
    return await Reservation.find();
}
async function getReservations(req, res) {
    try {
        const reservations = await _getReservations(req.query.roomId);
        res.status(200).json(reservations);
    } catch (err) {
        res.status(err.status ?? 500).json({
            message: err.status ? err.message : "Erreur serveur"
        });
    }
}
app.post("/rooms", addSalle);
app.get("/rooms", getSalles);
app.get("/rooms/:id", getSalle);
app.post("/reservations", addReservation);
app.get("/reservations", getReservations);
module.exports = { app, _checkAvailability, _addReservation };
if (require.main === module) {
    connectDb()
        .then(() => app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`)))
        .catch(err => console.error(err));
}
# Système de Gestion de Réservations de Salles (REST & gRPC) 

Backend Node.js permettant la gestion des salles et des réservations via une **API REST** (Express) et un **service gRPC**, partageant la même logique métier et persistés dans **MongoDB Atlas**.

---

## Architecture du projet

- `db.js` : Connexion à MongoDB Atlas et logique métier partagée (validation des salles, vérification des disponibilités, gestion des conflits de créneaux).
- `rest.js` : Définition des routes de l'API REST avec Express.
- `ReservationService.proto` : Contrat Protocol Buffers définissant le service gRPC `ReservationService`.
- `grpcServer.js` : Implémentation du serveur gRPC (`CheckAvailability` et `CreateReservation`).
- `server.js` : Point d'entrée principal permettant de démarrer simultanément les serveurs REST et gRPC.
- `client.js` : Script client gRPC permettant de tester les appels RPC.
- `.env.example` : Modèle des variables d'environnement nécessaires au fonctionnement de l'application.

---

## Prérequis

- **Node.js** (version 18 ou supérieure)
- Un cluster **MongoDB Atlas**
- Un client HTTP pour tester l'API REST (ex. **Bruno**, Postman ou `curl`)

---

## Installation et configuration

1. **Cloner le dépôt :**
   ```bash
   git clone [https://github.com/StellaAtangana/WebApiExam.git](https://github.com/StellaAtangana/WebApiExam.git)
   cd WebApiExam

## Installer les dépendances :
```bash
npm install express 
npm install nodemon
npm innstall mongoo dotenv @grpc/grpc-js @grpc/proto-loader
````
## Démarrage de l'application

- **Port REST :** `3000` (`http://localhost:3000`)
- **Port gRPC :** `50051` (`127.0.0.1:50051`)

### Commandes de lancement :
- **Lancer les deux serveurs ensemble (point d'entrée unifié) :**
```bash
node server.js
```
- **Ou lancer chaque composant individuellement :**
  - `node rest.js` : lancer le serveur REST (port `3000`).
  - `node grpcServer.js` : lancer le serveur gRPC (port `50051`).
  - `node client.js` : lancer le client gRPC.

---

## Endpoints et services exposés

### 1. API REST (`http://localhost:3000`)

| Méthode | Endpoint | Description | Codes HTTP |
| :--- | :--- | :--- | :--- |
| `POST` | `/rooms` | Créer une nouvelle salle (`_id`, `name`, `capacity`) | `201`, `400`, `409` |
| `GET` | `/rooms` | Récupérer la liste de toutes les salles | `200` |
| `GET` | `/rooms/:id` | Récupérer les détails d'une salle par son identifiant | `200`, `404` |
| `POST` | `/reservations` | Créer une réservation (`roomId`, `reservedBy`, `start`, `end`) | `201`, `400`, `404`, `409` |
| `GET` | `/reservations` | Lister les réservations (filtre optionnel `?roomId=...`) | `200` |

### 2. Service gRPC (`127.0.0.1:50051`)

Défini dans `ReservationService.proto` :
- `CheckAvailability(AvailabilityRequest)` : Vérifie si une salle est disponible sur un créneau donné (`start` / `end` au format ISO 8601).
- `CreateReservation(ReservationRequest)` : Crée une réservation si la salle existe (`NOT_FOUND` sinon) et qu'il n'y a aucun chevauchement de créneau (`ALREADY_EXISTS` en cas de conflit).

---

## Procédure de tests

1. **Configuration préalable :** S'assurer que le fichier `.env` est correctement configuré avec l'adresse de connexion MongoDB Atlas et démarrer les serveurs.
2. **Tester les 5 endpoints REST avec Bruno (`http://localhost:3000`) :**
   - **Créer une salle** via `POST /rooms` (ex. `_id: "ROOM-101"`, `name: "Salle Atlas"`, `capacity: 12`), puis vérifier sa présence avec `GET /rooms` et `GET /rooms/ROOM-101`.
   - **Créer une réservation** via `POST /reservations` et lister les réservations avec `GET /reservations` (et `?roomId=ROOM-101`).
   - **Vérifier les conflits de créneaux** en tentant de réserver la même salle sur un créneau qui se chevauche (retour `409 Conflict`).
3. **Tester les 2 méthodes gRPC via `node client.js` :**
   - Dans un second terminal, exécuter `node client.js` pour appeler `CheckAvailability` (vérifier la disponibilité de la salle) puis `CreateReservation` (créer la réservation).
   - Relancer `node client.js` sur le même créneau pour vérifier la détection de conflit (`available: false` / erreur `ALREADY_EXISTS`).
4. **Vérifier la persistance des données dans MongoDB Atlas :**
   - Arrêter les serveurs (`Ctrl + C`), les redémarrer, puis interroger à nouveau `GET /rooms` et `GET /reservations` dans Bruno (ou via MongoDB Compass) : toutes les salles et réservations créées précédemment sont conservées.

fait avec readme.so

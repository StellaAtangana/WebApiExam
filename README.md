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


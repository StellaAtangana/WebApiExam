const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const proto = grpc.loadPackageDefinition(
    protoLoader.loadSync(__dirname + "/reservation.proto")
);
const client = new proto.ReservationService(
    "127.0.0.1:50051",
    grpc.credentials.createInsecure()
);

function appeler(methode,data){
    return new Promise((resolve,reject)=>{
        client[methode](data,(error,response)=>{
            if(error) reject(error);
            else resolve(response);
        });
    });
}
async function main() {
    try {
        const salleId = "ID_DE_LA_SALLE";
        const debut = "2026-12-09T09:00:00Z";
        const fin = "2026-12-09T10:00:00Z";
        const disponibilite = await appeler("CheckAvailability", { salleId, debut, fin });
        console.log(disponibilite);
        if (disponibilite.available) {
            const reservation = await appeler("CreateReservation", {
                salleId,
                reservePar: "Alma",
                debut,
                fin
            });
            console.log(reservation);
        } else {
            console.log("Salle indisponible");
        }
    } catch (error) {
        console.error(error.message);
    } finally {
        client.close();
    }
}
main();
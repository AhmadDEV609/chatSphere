import "dotenv/config";
import http from "http";

import app from "./app.js";
import connectDB from "./db/db.connection.js";

import initializeSocket from "./config/socket.js";
import socketHandler from "./sockets/socket.handler.js";

const port = process.env.PORT || 5000;

const startServer = async () => {

    try {

        await connectDB();


        const httpServer = http.createServer(app);


        const io = initializeSocket(httpServer);


        socketHandler(io);


        httpServer.listen(port, () => {
            console.log(`Server running on port ${port}`);
        });

    } catch (error) {

        console.error("Server startup failed:", error);

        process.exit(1);
    }
};

startServer();

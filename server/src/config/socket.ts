import { Server } from "socket.io";
import type { Server as HttpServer } from "http";

const initializeSocket = (httpServer: HttpServer) => {

    const io = new Server(httpServer, {
        cors: {
            origin: "http://localhost:5173",
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    console.log("Socket.IO initialized");

    return io;
};

export default initializeSocket;

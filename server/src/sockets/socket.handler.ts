import type { Server } from "socket.io";
import socketAuth from "../middlewares/socketAuth.js";
import privateChat from "./privateChat.js";
import { joinGroupRoom } from "./grpChat.js";
import { grpMessage } from "./grpChat.js";
const socketHandler = (io: Server) => {
    io.use(socketAuth)
    io.on("connection", (socket) => {

        console.log("User connected:", socket.data.userId);
        socket.join(socket.data.userId.toString());
        privateChat(io, socket)
        joinGroupRoom(io, socket)
        grpMessage(io, socket)
        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);
        });

    });

};

export default socketHandler;

import type { Socket } from "socket.io";
import jwt from "jsonwebtoken";
import type { CustomJwtPayload } from "../types/express.js";

const socketAuth = (socket: Socket, next: (err?: Error) => void) => {

    try {

        const cookie = socket.handshake.headers.cookie;

        if (!cookie) {
            return next(new Error("Authentication required"));
        }

        const token = cookie.split("; ").find((c) => c.startsWith("accessToken="))?.split("=")[1];

        if (!token) {
            return next(new Error("Access token not found"));
        }

        const decoded = jwt.verify(
            token,
            process.env.acessToken_secret_key as string
        ) as CustomJwtPayload;

        socket.data.userId = decoded.userId;

        next();

    } catch (error) {

        next(new Error("Invalid or expired token"));

    }
};

export default socketAuth;
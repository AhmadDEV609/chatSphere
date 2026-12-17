import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import userRoute from "./routes/user.route.js";
import grpRoute from "./routes/grp.route.js";
import friendRoutes from "./routes/friend.route.js";
import conversationRoutes from "./routes/conversation.route.js";

import { auth } from "./middlewares/auth.middleware.js";
import { error } from "./middlewares/error.middleware.js";

const app = express();

app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


app.use("/api/v1/users", userRoute);
app.use("/api/v1/friends", friendRoutes);
app.use("/api/v1/conversations", conversationRoutes);
app.use("/api/v1/group", auth, grpRoute);
app.use(error);

export default app;

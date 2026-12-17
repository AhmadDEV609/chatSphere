
import { Router } from "express";

import {
    addFriend,
    getFriends,
    removeFriend,
    searchUsers
} from "../controller/friend.controller.js";

import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/search", auth, searchUsers);

router.post("/add/:userId", auth, addFriend);


router.get("/", auth, getFriends);


router.delete("/remove/:userId", auth, removeFriend);

export default router;

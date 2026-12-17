
import { Router } from "express";
import upload from "../middlewares/multer.middleware.js";

import {
    createGrp,
    getGroups,
    getGroupDetails,
    joinGroup,
    addMember,
    removeMember,
    deleteGrp,
    getGroupMessages,
    searchGroups,
} from "../controller/createGrp.controller.js";

const grpRoute = Router();

grpRoute.post("/", upload.single("image"), createGrp);

grpRoute.get("/", getGroups);


grpRoute.get("/discover", searchGroups);

grpRoute.post("/:conversationId/join", joinGroup);

grpRoute.post("/:conversationId/members", addMember);
grpRoute.delete("/:conversationId/members/:userId", removeMember);

grpRoute.get("/:conversationId/messages", getGroupMessages);
grpRoute.delete("/:conversationId", deleteGrp);
grpRoute.get("/:conversationId", getGroupDetails);

export default grpRoute;

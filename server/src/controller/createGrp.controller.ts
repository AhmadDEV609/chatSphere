
import asynHandler from "../helper/asynHandler.js";
import type { Request, Response, NextFunction } from "express";
import Conversation from "../models/conversations.model.js";
import Message from "../models/message.model.js";
import uploadToCloudinary from "../helper/cloudinary.js";
import { encryptText, decryptText } from "../helper/encryption.js";
import mongoose from "mongoose";

const sendError = (message: string, status: number, next: NextFunction) => {
    const error = new Error(message) as Error & { status: number };
    error.status = status;
    return next(error);
};

const getUserId = (req: Request) => req.user?.userId?.toString();


const createGrp = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { grpName } = req.body;
    const userId = getUserId(req);
    const adminName = req.user?.name;
    const image = req.file;

    if (!userId || !mongoose.isValidObjectId(userId)) {
        return sendError("Unauthorized user", 401, next);
    }

    if (!grpName || typeof grpName !== "string" || !grpName.trim()) {
        return sendError("Group name is required", 400, next);
    }

    if (!image) {
        return sendError("Group image is required", 400, next);
    }

    const existing = await Conversation.findOne({
        grpName: grpName.trim(),
        isGrp: true,
        grpAdmin: userId,
    });

    if (existing) {
        return sendError("Group already exists", 409, next);
    }

    const uploadedImage = await uploadToCloudinary(
        image.buffer,
        "grpImages"
    );

    const group = await Conversation.create({
        participants: [new mongoose.Types.ObjectId(userId)],
        grpAdmin: new mongoose.Types.ObjectId(userId),
        grpAdminName: adminName || "",
        grpName: grpName.trim(),
        isGrp: true,
        grpImage_url: uploadedImage.secure_url,
        grpImage_url_publicId: uploadedImage.public_id,
    });

    return res.status(201).json({
        success: true,
        message: "Group created successfully",
        data: group,
    });
});


const getGroups = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const userId = getUserId(req);

    if (!userId || !mongoose.isValidObjectId(userId)) {
        return sendError("Unauthorized user", 401, next);
    }

    const groups = await Conversation.find({
        isGrp: true,
        participants: userId,
    })
        .populate("participants", "name email")
        .populate("grpAdmin", "name email")
        .sort({ updatedAt: -1 });

    return res.status(200).json({
        success: true,
        count: groups.length,
        data: groups,
    });
});


const getGroupDetails = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId } = req.params;
    const userId = getUserId(req);

    if (!userId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (!mongoose.isValidObjectId(conversationId)) {
        return sendError("Invalid group ID", 400, next);
    }

    const group = await Conversation.findOne({
        _id: conversationId,
        isGrp: true,
        participants: userId,
    })
        .populate("participants", "name email")
        .populate("grpAdmin", "name email");

    if (!group) {
        return sendError("Group not found or you are not a member", 404, next);
    }

    return res.status(200).json({
        success: true,
        data: group,
    });
});


const joinGroup = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId } = req.params;
    const userId = getUserId(req);

    if (!userId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (!mongoose.isValidObjectId(conversationId)) {
        return sendError("Invalid group ID", 400, next);
    }

    const group = await Conversation.findOneAndUpdate(
        {
            _id: conversationId,
            isGrp: true,
            participants: { $ne: userId },
        },
        {
            $addToSet: {
                participants: new mongoose.Types.ObjectId(userId),
            },
        },
        { new: true }
    );

    if (!group) {
        const existing = await Conversation.findOne({
            _id: conversationId,
            isGrp: true,
        });

        if (!existing) {
            return sendError("Group not found", 404, next);
        }

        return sendError("You are already a member of this group", 409, next);
    }

    return res.status(200).json({
        success: true,
        message: "Group joined successfully",
        data: group,
    });
});


const addMember = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId } = req.params;
    const { userId: memberId } = req.body;
    const requesterId = getUserId(req);

    if (!requesterId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (
        !mongoose.isValidObjectId(conversationId) ||
        !mongoose.isValidObjectId(memberId)
    ) {
        return sendError("Invalid group ID or member ID", 400, next);
    }

    const group = await Conversation.findOne({
        _id: conversationId,
        isGrp: true,
    });

    if (!group) {
        return sendError("Group not found", 404, next);
    }

    if (group.grpAdmin?.toString() !== requesterId) {
        return sendError("Only group admin can add members", 403, next);
    }

    if (group.participants.some(id => id.toString() === memberId)) {
        return sendError("User is already a group member", 409, next);
    }

    const updatedGroup = await Conversation.findByIdAndUpdate(
        conversationId,
        {
            $addToSet: {
                participants: new mongoose.Types.ObjectId(memberId),
            },
        },
        { new: true }
    ).populate("participants", "name email");

    return res.status(200).json({
        success: true,
        message: "Member added successfully",
        data: updatedGroup,
    });
});


const removeMember = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId, userId: memberId } = req.params;
    const requesterId = getUserId(req);

    if (!requesterId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (
        !mongoose.isValidObjectId(conversationId) ||
        !mongoose.isValidObjectId(memberId)
    ) {
        return sendError("Invalid group ID or member ID", 400, next);
    }

    const group = await Conversation.findOne({
        _id: conversationId,
        isGrp: true,
    });

    if (!group) {
        return sendError("Group not found", 404, next);
    }

    if (group.grpAdmin?.toString() !== requesterId) {
        return sendError("Only group admin can remove members", 403, next);
    }

    if (group.grpAdmin?.toString() === memberId) {
        return sendError("Group admin cannot be removed", 400, next);
    }

    if (!group.participants.some(id => id.toString() === memberId)) {
        return sendError("User is not a group member", 404, next);
    }

    const updatedGroup = await Conversation.findByIdAndUpdate(
        conversationId,
        {
            $pull: {
                participants: new mongoose.Types.ObjectId(memberId as string),
            },
        },
        { new: true }
    ).populate("participants", "name email");

    return res.status(200).json({
        success: true,
        message: "Member removed successfully",
        data: updatedGroup,
    });
});


const deleteGrp = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId } = req.params;
    const requesterId = getUserId(req);

    if (!requesterId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (!mongoose.isValidObjectId(conversationId)) {
        return sendError("Invalid group ID", 400, next);
    }

    const group = await Conversation.findOne({
        _id: conversationId,
        isGrp: true,
    });

    if (!group) {
        return sendError("Group not found", 404, next);
    }

    if (group.grpAdmin?.toString() !== requesterId) {
        return sendError("Only group admin can delete this group", 403, next);
    }

    await Message.deleteMany({
        conversationId: group._id,
    });

    await Conversation.findByIdAndDelete(conversationId);

    return res.status(200).json({
        success: true,
        message: "Group and its messages deleted successfully",
    });
});


const getGroupMessages = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { conversationId } = req.params;
    const userId = getUserId(req);

    if (!userId) {
        return sendError("Unauthorized user", 401, next);
    }

    if (!mongoose.isValidObjectId(conversationId)) {
        return sendError("Invalid group ID", 400, next);
    }

    const group = await Conversation.findOne({
        _id: conversationId,
        isGrp: true,
        participants: userId,
    });

    if (!group) {
        return sendError("Group not found or you are not a member", 404, next);
    }

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
        Message.find({ conversationId: group._id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("senderId", "name email")
            .populate("replyTo"),

        Message.countDocuments({ conversationId: group._id }),
    ]);

    const decryptedMessages = messages.reverse().map(message => {
        const item = message.toObject();

        if (item.msg) {
            try {
                item.msg = decryptText(item.msg);
            } catch {
                // Preserve the original value if decryption fails.
            }
        }

        return item;
    });

    return res.status(200).json({
        success: true,
        data: decryptedMessages,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    });
});


const searchGroups = asynHandler(async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const userId = req.user?.userId?.toString();

    if (!userId || !mongoose.isValidObjectId(userId)) {
        return sendError("Unauthorized user", 401, next);
    }

    const search = typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const skip = (page - 1) * limit;


    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const filter: any = {
        isGrp: true,
        participants: { $ne: new mongoose.Types.ObjectId(userId) },
    };


    if (escapedSearch) {
        filter.grpName = {
            $regex: escapedSearch,
            $options: "i",
        };
    }

    const [groups, total] = await Promise.all([
        Conversation.find(filter)
            .select("grpName grpImage_url grpAdminName participants createdAt")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Conversation.countDocuments(filter),
    ]);

    const results = groups.map(group => ({
        _id: group._id,
        grpName: group.grpName,
        grpImage_url: group.grpImage_url,
        grpAdminName: group.grpAdminName,
        memberCount: group.participants.length,
        createdAt: group.createdAt,
    }));

    return res.status(200).json({
        success: true,
        count: results.length,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        data: results,
    });
});



export {
    createGrp,
    getGroups,
    getGroupDetails,
    joinGroup,
    addMember,
    removeMember,
    deleteGrp,
    getGroupMessages,
    searchGroups,
};
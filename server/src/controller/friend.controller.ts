
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import user from "../models/user.model.js";
import friendShip from "../models/friendship.model.js";
import asynHandler from "../helper/asynHandler.js";

const addFriend = asynHandler(
    async (req: Request, res: Response, next: NextFunction) => {
        const currentUserId = req.user?.userId;
        const userId = req.params.userId as string;

        if (!currentUserId) {
            const error = new Error("Unauthorized user") as Error & { status: number };
            error.status = 401;
            return next(error);
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            const error = new Error("Invalid user ID") as Error & { status: number };
            error.status = 400;
            return next(error);
        }

        if (currentUserId.toString() === userId) {
            const error = new Error("You cannot add yourself") as Error & { status: number };
            error.status = 400;
            return next(error);
        }

        const friendUser = await user.findById(userId);

        if (!friendUser) {
            const error = new Error("User not found") as Error & { status: number };
            error.status = 404;
            return next(error);
        }

        const existingFriendship = await friendShip.findOne({
            $or: [
                { user1: currentUserId, user2: userId },
                { user1: userId, user2: currentUserId }
            ]
        });

        if (existingFriendship) {
            const error = new Error("Friend already exists") as Error & { status: number };
            error.status = 409;
            return next(error);
        }

        const sortedIds = [currentUserId.toString(), userId].sort();

        const friendship = await friendShip.create({
            user1: sortedIds[0],
            user2: sortedIds[1]
        });

        res.status(201).json({
            success: true,
            message: "Friend added successfully",
            friendship
        });
    }
);

const getFriends = asynHandler(
    async (req: Request, res: Response, next: NextFunction) => {
        const currentUserId = req.user?.userId;

        if (!currentUserId) {
            const error = new Error("Unauthorized user") as Error & { status: number };
            error.status = 401;
            return next(error);
        }

        const friendships = await friendShip.find({
            $or: [
                { user1: currentUserId },
                { user2: currentUserId }
            ]
        })
            .populate("user1", "name email ProfileImage Bio country")
            .populate("user2", "name email ProfileImage Bio country");

        const friends = friendships.map((friendship: any) => {
            const firstUser = friendship.user1;
            const secondUser = friendship.user2;

            return firstUser._id.toString() === currentUserId.toString()
                ? secondUser
                : firstUser;
        });

        res.status(200).json({
            success: true,
            message: "Friends fetched successfully",
            totalFriends: friends.length,
            friends
        });
    }
);

const removeFriend = asynHandler(
    async (req: Request, res: Response, next: NextFunction) => {
        const currentUserId = req.user?.userId;
        const userId = req.params.userId as string;

        if (!currentUserId) {
            const error = new Error("Unauthorized user") as Error & { status: number };
            error.status = 401;
            return next(error);
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            const error = new Error("Invalid user ID") as Error & { status: number };
            error.status = 400;
            return next(error);
        }

        const friendship = await friendShip.findOneAndDelete({
            $or: [
                { user1: currentUserId, user2: userId },
                { user1: userId, user2: currentUserId }
            ]
        });

        if (!friendship) {
            const error = new Error("Friendship not found") as Error & { status: number };
            error.status = 404;
            return next(error);
        }

        res.status(200).json({
            success: true,
            message: "Friend removed successfully"
        });
    }
);

const searchUsers = asynHandler(
    async (req: Request, res: Response, next: NextFunction) => {
        const currentUserId = req.user?.userId;
        const email = typeof req.query.email === "string"
            ? req.query.email.trim()
            : "";

        if (!currentUserId) {
            const error = new Error("Unauthorized user") as Error & { status: number };
            error.status = 401;
            return next(error);
        }

        if (!email) {
            const error = new Error("Email is required") as Error & { status: number };
            error.status = 400;
            return next(error);
        }

        const searchedUser = await user.findOne({
            email: {
                $regex: `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                $options: "i"
            }
        }).select("name email ProfileImage Bio country");

        if (!searchedUser) {
            const error = new Error("No user found with this email") as Error & { status: number };
            error.status = 404;
            return next(error);
        }

        if (searchedUser._id.toString() === currentUserId.toString()) {
            const error = new Error("You cannot add yourself") as Error & { status: number };
            error.status = 400;
            return next(error);
        }

        const existingFriendship = await friendShip.findOne({
            $or: [
                { user1: currentUserId, user2: searchedUser._id },
                { user1: searchedUser._id, user2: currentUserId }
            ]
        });

        res.status(200).json({
            success: true,
            message: "User found successfully",
            isFriend: !!existingFriendship,
            user: searchedUser
        });
    }
);

export {
    addFriend,
    getFriends,
    removeFriend,
    searchUsers
};

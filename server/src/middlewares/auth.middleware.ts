import asynHandler from "../helper/asynHandler.js";
import type { Request, Response, NextFunction } from "express";
import jwt from 'jsonwebtoken'
import user from "../models/user.model.js";
import { CustomJwtPayload } from "../types/express.js";
import generateToken from "../helper/generateTokens.js";

const auth = asynHandler(async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.accessToken
    if (!token) {
        const err = new Error('token is not found') as Error & { status: number }
        err.status = 404
        return next(err)
    }
    const decode = jwt.verify(token, process.env.acessToken_secret_key as string) as CustomJwtPayload
    req.user = decode
    next()
})



const refreshToken = asynHandler(async (req: Request, res: Response, next: NextFunction) => {

    const token = req.cookies?.refreshToken;

    if (!token) {
        const err = new Error("Refresh token not found") as Error & { status: number };
        err.status = 401;
        return next(err);
    }

    const secret = process.env.refreshToken_secret_key;

    if (!secret) {
        throw new Error("Refresh token secret missing");
    }

    let decoded: CustomJwtPayload;

    try {
        decoded = jwt.verify(token, secret) as CustomJwtPayload;
    } catch {
        const err = new Error("Invalid or expired refresh token") as Error & { status: number };
        err.status = 401;
        return next(err);
    }

    const findUser = await user.findOne({
        _id: decoded.userId,
        refreshToken: token
    });

    if (!findUser) {
        const err = new Error("Invalid refresh session") as Error & { status: number };
        err.status = 401;
        return next(err);
    }


    const newTokens = generateToken(findUser);


    findUser.refreshToken = newTokens.refreshToken;

    await findUser.save();

    res.cookie("accessToken", newTokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 15 * 60 * 1000,
        sameSite: "strict"
    });

    res.cookie("refreshToken", newTokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
        sameSite: "strict"
    });

    res.status(200).json({
        message: "Token refreshed successfully"
    });
});






export { auth, refreshToken }
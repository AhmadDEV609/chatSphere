import user from "../models/user.model.js";
import asynHandler from "../helper/asynHandler.js";
import type { signup as SignupType, login as LoginType } from "../types/user.type.js";
import { Request, Response, NextFunction } from "express";
import uploadToCloudinary from "../helper/cloudinary.js";
import generateToken from "../helper/generateTokens.js";
import bcrypt from 'bcrypt'

const signup = asynHandler(async (req: Request<{}, {}, SignupType>, res: Response, next: NextFunction) => {
    const { name, email, password, country, bio } = req.body
    if (!name || !email || !password || !country || !bio) {
        const error = new Error("All fields are required") as Error & { status: number };
        error.status = 400
        return next(error)
    }
    const alreadyExist = await user.findOne({ email });

    if (alreadyExist) {
        const error = new Error("Email already exists") as Error & { status: number };
        error.status = 409;
        return next(error);
    }
    const image = req.file
    if (!image) {
        const error = new Error("image is also required") as Error & { status: number };
        error.status = 400
        return next(error)
    }
    const hashPassword = await bcrypt.hash(password, 10)
    const userImage = await uploadToCloudinary(image.buffer, 'userImage')
    const userData = await user.create({
        name: name,
        email: email,
        password: hashPassword,
        country: country,
        ProfileImage: userImage.secure_url,
        public_id: userImage.public_id,
        Bio: bio
    })
    res.status(201).json({
        message: "signup is created successfully",
        userData
    })
})

const login = asynHandler(async (
    req: Request<{}, {}, LoginType>,
    res: Response,
    next: NextFunction
) => {

    const { email, password } = req.body;

    if (!email || !password) {
        const error = new Error("All fields are required") as Error & { status: number };
        error.status = 400;
        return next(error);
    }

    const findUser = await user.findOne({ email });

    if (!findUser) {
        const error = new Error("Invalid email or password") as Error & { status: number };
        error.status = 401;
        return next(error);
    }

    const isPasswordCorrect = await bcrypt.compare(password, findUser.password);

    if (!isPasswordCorrect) {
        const error = new Error("Invalid email or password") as Error & { status: number };
        error.status = 401;
        return next(error);
    }

    const token = generateToken(findUser);

    findUser.refreshToken = token.refreshToken;

    await findUser.save();

    res.cookie("accessToken", token.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 15 * 60 * 1000,
        sameSite: "strict"
    });

    res.cookie("refreshToken", token.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 30 * 24 * 60 * 60 * 1000,
        sameSite: "strict"
    });

    res.status(200).json({
        message: "Login successful"
    });

});




const logout = async (req: Request, res: Response) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (refreshToken) {
            await user.updateOne(
                { _id: req.user?.userId },
                { $unset: { refreshToken: 1 } }
            );
        }

        res.clearCookie("accessToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "none",
            path: "/",
        });

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Logout failed",
        });
    }
};


const getUser = asynHandler(
    async (req: Request, res: Response, next: NextFunction) => {
        const findUser = await user.findById(req.user?.userId)
            .select("name email ProfileImage Bio country");

        if (!findUser) {
            const error = new Error("User not found") as Error & {
                status: number;
            };

            error.status = 401;
            return next(error);
        }

        res.status(200).json({
            success: true,
            user: findUser
        });
    }
);




export { signup, login, logout, getUser }
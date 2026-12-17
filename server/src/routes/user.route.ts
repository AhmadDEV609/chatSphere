import { Router } from "express";
import { signup, login, logout, getUser } from "../controller/user.controller.js";
import upload from "../middlewares/multer.middleware.js";
import { refreshToken } from "../middlewares/auth.middleware.js";
import { auth } from "../middlewares/auth.middleware.js";
const userRoute = Router()


userRoute.post('/signup', upload.single('image'), signup)
userRoute.post('/login', login)
userRoute.post('/logout', logout)
userRoute.post('/refreshToken', refreshToken)
userRoute.get('/getUser', auth, getUser)




export default userRoute
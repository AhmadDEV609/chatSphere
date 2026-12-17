import jwt from 'jsonwebtoken'


interface IUser {
    name: string,
    email: string,
    ProfileImage: string
}


const generateToken = (user: IUser & { _id: unknown }) => {
    const acessToken_key = process.env.acessToken_secret_key
    const refreshToken_key = process.env.refreshToken_secret_key
    if (!acessToken_key) {
        throw new Error(
            "JWT secrets are missing in environment variables"
        );
    }
    if (!refreshToken_key) {
        throw new Error(
            "JWT secrets are missing in environment variables"
        );
    }

    const payload = {
        userId: String(user._id),
        email: user.email,
        name: user.name
    };
    const accessToken = jwt.sign(
        payload,
        acessToken_key,
        { expiresIn: '15m' }
    )
    const refreshToken = jwt.sign(
        payload,
        refreshToken_key,
        { expiresIn: '30d' }
    )

    return { accessToken, refreshToken }
}


export default generateToken
import api from "./axios.js";

export const addFriend = async (userId: string) => {
    const { data } = await api.post(`/friends/add/${userId}`);
    return data;
};

export const getFriends = async () => {
    const { data } = await api.get("/friends");
    return data;
};

export const removeFriend = async (userId: string) => {
    const { data } = await api.delete(`/friends/remove/${userId}`);
    return data;
};

export const searchUsers = async (email: string) => {
    const { data } = await api.get("/friends/search", {
        params: { email },
    });
    return data;
};
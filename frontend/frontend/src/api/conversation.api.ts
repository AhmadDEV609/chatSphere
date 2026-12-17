import api from "./axios";

export const getConversations = async () => {
    const response = await api.get("/conversations");
    return response.data;
};

export const getConversationMessages = async (conversationId: string) => {
    const response = await api.get(`/conversations/${conversationId}/messages`);
    return response.data;
};
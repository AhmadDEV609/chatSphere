import api from "./axios";

export interface Participant {
    _id: string;
    name?: string;
    email?: string;
    ProfileImage?: string;
}

export interface Group {
    _id: string;
    grpName: string;
    grpAdminName?: string;
    grpAdmin?: string | Participant;
    grpImage_url?: string;
    memberCount?: number;
    participants?: (string | Participant)[];
    isGrp?: boolean;
    createdAt?: string;
}

export interface GroupDetails extends Omit<Group, "participants"> {
    participants: Participant[];
}

interface GroupsResponse {
    success: boolean;
    count: number;
    data: Group[];
}

interface GroupResponse {
    success: boolean;
    message: string;
    data: GroupDetails;
}

interface SearchGroupsResponse {
    success: boolean;
    count: number;
    total: number;
    page: number;
    totalPages: number;
    data: Group[];
}

export const getMyGroups = async () => {
    const response = await api.get<GroupsResponse>("/group");
    return response.data;
};

export const searchGroups = async (
    search: string = "",
    page: number = 1,
    limit: number = 20
) => {
    const response = await api.get<SearchGroupsResponse>("/group/discover", {
        params: { search, page, limit },
    });
    return response.data;
};

// FIX: spaces hata diye URL se
export const joinGroup = async (conversationId: string) => {
    const response = await api.post<GroupResponse>(
        `/group/${conversationId}/join`
    );
    return response.data;
};

export const createGroup = async (grpName: string, image: File) => {
    const formData = new FormData();
    formData.append("grpName", grpName);
    formData.append("image", image);

    const response = await api.post<GroupResponse>("/group", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
};

export const getGroupDetails = async (conversationId: string) => {
    const response = await api.get<GroupResponse>(`/group/${conversationId}`);
    return response.data;
};

export const deleteGroup = async (conversationId: string) => {
    const response = await api.delete(`/group/${conversationId}`);
    return response.data;
};

export const getGroupMessages = async (
    conversationId: string,
    page: number = 1,
    limit: number = 30
) => {
    const response = await api.get(`/group/${conversationId}/messages`, {
        params: { page, limit },
    });
    return response.data;
};

export const addGroupMember = async (
    conversationId: string,
    userId: string
) => {
    const response = await api.post(`/group/${conversationId}/members`, {
        userId,
    });
    return response.data;
};

export const removeGroupMember = async (
    conversationId: string,
    userId: string
) => {
    const response = await api.delete(
        `/group/${conversationId}/members/${userId}`
    );
    return response.data;
};
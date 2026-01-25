import axiosInstance from "./api";

interface payload {
    name: string,
    email: string,
    password: number | string
}

export const registerUser = async (payload: payload) => {
    debugger
    const { data } = await axiosInstance.post("/api/auth/register", payload)

    return data;
};

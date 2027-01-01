import axios from "axios";

const api = axios.create({

    baseURL: import.meta.env.VITE_API_URL || "/api",

    timeout: 10000,

    headers: {
        "Content-Type": "application/json"
    }

});


// Automatically attach JWT to requests
api.interceptors.request.use((config) => {

    const token = sessionStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});


// Handle expired or invalid tokens
api.interceptors.response.use(

    (response) => response,

    (error) => {

        if (
            error.response?.status === 401 &&
            error.config?.url !== "/auth/login"
        ) {

            sessionStorage.removeItem("token");

            window.dispatchEvent(
                new Event("auth-expired")
            );
        }

        return Promise.reject(error);
    }

);

export default api;
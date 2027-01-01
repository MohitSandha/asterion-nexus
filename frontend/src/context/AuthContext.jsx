import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import api from "../api/client.js";


const AuthContext = createContext(null);


export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);


    // Restore authenticated session
    useEffect(() => {

        async function restoreSession() {

            const token = sessionStorage.getItem("token");

            if (!token) {
                setLoading(false);
                return;
            }

            try {

                const response = await api.get("/auth/me");

                setUser(response.data);

            } catch {

                sessionStorage.removeItem("token");
                setUser(null);

            } finally {

                setLoading(false);
            }
        }

        restoreSession();

    }, []);


    // Handle expired authentication
    useEffect(() => {

        function handleExpiredSession() {

            setUser(null);
            setLoading(false);
        }

        window.addEventListener(
            "auth-expired",
            handleExpiredSession
        );

        return () => {

            window.removeEventListener(
                "auth-expired",
                handleExpiredSession
            );
        };

    }, []);


    // Authenticate user
    async function login(email, password) {

        try {

            const response = await api.post("/auth/login", {
                email,
                password
            });

            sessionStorage.setItem(
                "token",
                response.data.token
            );

            const userResponse = await api.get("/auth/me");

            setUser(userResponse.data);

            return userResponse.data;

        } catch (error) {

            sessionStorage.removeItem("token");
            setUser(null);

            throw error;
        }
    }


    // End authenticated session
    function logout() {

        sessionStorage.removeItem("token");

        setUser(null);
    }


    return (

        <AuthContext.Provider value={{
            user,
            loading,
            login,
            logout,
            isAuthenticated: Boolean(user)
        }}>

            {children}

        </AuthContext.Provider>

    );
}


export function useAuth() {

    return useContext(AuthContext);
}
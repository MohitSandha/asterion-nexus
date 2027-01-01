import { useState } from "react";

import {
    Navigate,
    useNavigate
} from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";


export default function Login() {

    const { login, isAuthenticated } = useAuth();

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);


    async function handleSubmit(event) {

        event.preventDefault();

        setError("");
        setSubmitting(true);

        try {

            await login(email, password);

            navigate("/dashboard", { replace: true });

        } catch (error) {

            setError(
                error.response?.data?.error ||
                "Unable to connect to the server"
            );

        } finally {

            setSubmitting(false);
        }
    }


    if (isAuthenticated) {

        return <Navigate to="/dashboard" replace />;
    }


    return (

        <div className="
            min-vh-100
            d-flex
            align-items-center
            justify-content-center
            p-3
        ">

            <div
                className="card shadow-sm p-4 w-100"
                style={{ maxWidth: "420px" }}
            >

                <div className="text-center mb-4">

                    <h2>Asterion Nexus</h2>

                    <p className="text-muted">
                        Enterprise Project Management
                    </p>

                </div>

                <hr />

                <h4 className="mb-3">Sign in</h4>


                {error && (

                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>

                )}


                <form onSubmit={handleSubmit}>

                    <div className="mb-3">

                        <label
                            htmlFor="email"
                            className="form-label"
                        >
                            Email address
                        </label>

                        <input
                            id="email"
                            type="email"
                            className="form-control"
                            placeholder="Enter your email"
                            autoComplete="username"
                            value={email}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                            required
                        />

                    </div>


                    <div className="mb-4">

                        <label
                            htmlFor="password"
                            className="form-label"
                        >
                            Password
                        </label>

                        <input
                            id="password"
                            type="password"
                            className="form-control"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            value={password}
                            onChange={event =>
                                setPassword(event.target.value)
                            }
                            required
                        />

                    </div>


                    <button
                        type="submit"
                        className="btn btn-primary w-100"
                        disabled={submitting}
                    >

                        {submitting
                            ? "Signing in..."
                            : "Sign in"}

                    </button>

                </form>


                <p className="
                    text-muted
                    text-center
                    small
                    mt-4
                    mb-0
                ">

                    Authorised personnel only

                </p>

            </div>

        </div>

    );
}
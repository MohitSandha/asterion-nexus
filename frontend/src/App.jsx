
import { useState, useEffect } from "react";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

function App() {
    const [status, setStatus] = useState("Connecting...");
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        axios.get("http://localhost:5001/api/health")
            .then(response => {
                setStatus(response.data.message);
                setConnected(true);
            })
            .catch(() => {
                setStatus("Unable to connect to backend");
                setConnected(false);
            });
    }, []);

    return (
        <div className="container py-5">
            <h1>Asterion Nexus</h1>

            <p className="text-secondary">
                Engineering Knowledge and Collaboration Platform
            </p>

            <div className={`alert ${
                connected ? "alert-success" : "alert-warning"
            }`}>
                {status}
            </div>
        </div>
    );
}

export default App;

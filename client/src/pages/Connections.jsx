import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

function Connections() {
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState([]);
  const [message, setMessage] = useState("");

  const fetchData = async () => {
    try {
      const reqRes = await API.get("/connections/requests");
      const conRes = await API.get("/connections");

      setRequests(reqRes.data.requests);
      setConnections(conRes.data.connections);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load connections");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const acceptRequest = async (id) => {
    try {
      await API.put(`/connections/${id}/accept`);
      setMessage("Connection accepted");
      fetchData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to accept connection");
    }
  };

  const rejectRequest = async (id) => {
    try {
      await API.put(`/connections/${id}/reject`);
      setMessage("Connection rejected");
      fetchData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to reject connection");
    }
  };

  return (
    <div className="page">
      <h1>Connections</h1>

      {message && <p className="message">{message}</p>}

      <h2>Incoming Requests</h2>

      {requests.length === 0 && <p>No pending connection requests.</p>}

      <div className="grid">
        {requests.map((request) => (
          <div className="card" key={request.id}>
            <h2>{request.name}</h2>
            <p>{request.email}</p>
            <p>{request.profession || "No profession"}</p>

            <div className="button-row">
              <button onClick={() => acceptRequest(request.id)}>Accept</button>
              <button className="danger" onClick={() => rejectRequest(request.id)}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2>My Connections</h2>

      {connections.length === 0 && <p>No accepted connections yet.</p>}

      <div className="grid">
        {connections.map((connection) => (
          <div className="card" key={connection.id}>
            <h2>{connection.name}</h2>
            <p>{connection.profession || "No profession"}</p>
            <p>{connection.city || "No city"}</p>

            <div className="button-row">
              <Link className="button-link" to={`/profile/${connection.user_id}`}>
                Profile
              </Link>

              <Link className="button-link" to={`/chat/${connection.user_id}`}>
                Chat
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Connections;
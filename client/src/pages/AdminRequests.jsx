import { useEffect, useState } from "react";
import API from "../services/api";

function AdminRequests() {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("");

  const fetchRequests = async () => {
    try {
      const res = await API.get("/admin/join-requests");
      setRequests(res.data.requests);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load requests");
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const approveRequest = async (id) => {
    try {
      await API.put(`/admin/join-requests/${id}/approve`);
      setMessage("Request approved");
      fetchRequests();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to approve request");
    }
  };

  const rejectRequest = async (id) => {
    try {
      await API.put(`/admin/join-requests/${id}/reject`);
      setMessage("Request rejected");
      fetchRequests();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to reject request");
    }
  };

  return (
    <div className="page">
      <h1>Admin Join Requests</h1>

      {message && <p className="message">{message}</p>}

      {requests.length === 0 && <p>No pending join requests.</p>}

      <div className="grid">
        {requests.map((request) => (
          <div className="card" key={request.id}>
            <h2>{request.user_name}</h2>
            <p>{request.email}</p>
            <p>
              <strong>Community:</strong> {request.community_name}
            </p>
            <p>
              <strong>Status:</strong> {request.status}
            </p>

            <div className="button-row">
              <button onClick={() => approveRequest(request.id)}>Approve</button>
              <button className="danger" onClick={() => rejectRequest(request.id)}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminRequests;
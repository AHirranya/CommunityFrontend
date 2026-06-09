import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

function Communities() {
  const savedUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [communities, setCommunities] = useState([]);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
  });

  const fetchCommunities = async () => {
    try {
      const res = await API.get("/communities");
      setCommunities(res.data.communities);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load communities");
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const createCommunity = async (e) => {
    e.preventDefault();

    try {
      setMessage("");

      await API.post("/communities", form);

      setForm({
        name: "",
        category: "",
        description: "",
      });

      setMessage("Community created successfully");
      fetchCommunities();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to create community");
    }
  };

  const joinCommunity = async (communityId) => {
    try {
      setMessage("");

      await API.post(`/communities/${communityId}/join`);

      setMessage("Join request sent successfully");
      fetchCommunities();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to send join request");
    }
  };

  return (
    <div className="page">
      <h1>Communities</h1>

      {message && <p className="message">{message}</p>}

      {savedUser.role === "admin" && (
        <div className="card form-card">
          <h2>Create Community</h2>

          <form onSubmit={createCommunity}>
            <input
              type="text"
              name="name"
              placeholder="Community name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="category"
              placeholder="Category"
              value={form.category}
              onChange={handleChange}
            />

            <textarea
              name="description"
              placeholder="Community description"
              value={form.description}
              onChange={handleChange}
            />

            <button type="submit">Create Community</button>
          </form>
        </div>
      )}

      <div className="grid">
        {communities.map((community) => (
          <div className="card" key={community.id}>
            <h2>{community.name}</h2>
            <p>{community.category || "No category"}</p>
            <p>{community.description || "No description"}</p>

            <p>
              <strong>Status:</strong> {community.my_status}
            </p>

            {community.my_status === "not_joined" && (
              <button onClick={() => joinCommunity(community.id)}>
                Join Community
              </button>
            )}

            {community.my_status === "pending" && (
              <button disabled>Request Pending</button>
            )}

            {community.my_status === "approved" && (
              <Link className="button-link" to={`/communities/${community.id}/members`}>
                View Members
              </Link>
            )}

            {community.my_status === "rejected" && <button disabled>Rejected</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Communities;
import { useEffect, useState } from "react";
import API from "../services/api";

function PartnerRequests() {
  const [communities, setCommunities] = useState([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [partnerRequests, setPartnerRequests] = useState([]);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    project_title: "",
    project_description: "",
    skills_required: "",
    team_size_needed: "",
  });

  const fetchCommunities = async () => {
    try {
      const res = await API.get("/communities");

      const approved = res.data.communities.filter(
        (community) => community.my_status === "approved"
      );

      setCommunities(approved);

      if (approved.length > 0) {
        setSelectedCommunity(approved[0].id);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load communities");
    }
  };

  const fetchPartnerRequests = async () => {
    if (!selectedCommunity) return;

    try {
      const res = await API.get("/partner-requests", {
        params: {
          community_id: selectedCommunity,
        },
      });

      setPartnerRequests(res.data.partnerRequests);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load partner requests");
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  useEffect(() => {
    fetchPartnerRequests();
  }, [selectedCommunity]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const toArray = (value) => {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  };

  const createPartnerRequest = async (e) => {
    e.preventDefault();

    try {
      await API.post("/partner-requests", {
        community_id: selectedCommunity,
        project_title: form.project_title,
        project_description: form.project_description,
        skills_required: toArray(form.skills_required),
        team_size_needed: Number(form.team_size_needed),
      });

      setForm({
        project_title: "",
        project_description: "",
        skills_required: "",
        team_size_needed: "",
      });

      setMessage("Partner request created");
      fetchPartnerRequests();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to create partner request");
    }
  };

  return (
    <div className="page">
      <h1>Project Partner Finder</h1>

      {message && <p className="message">{message}</p>}

      {communities.length === 0 ? (
        <p>You must be approved in a community to create or view partner requests.</p>
      ) : (
        <>
          <select
            value={selectedCommunity}
            onChange={(e) => setSelectedCommunity(e.target.value)}
          >
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>

          <div className="card form-card">
            <h2>Create Collaboration Request</h2>

            <form onSubmit={createPartnerRequest}>
              <input
                type="text"
                name="project_title"
                placeholder="Project Title"
                value={form.project_title}
                onChange={handleChange}
                required
              />

              <textarea
                name="project_description"
                placeholder="Project Description"
                value={form.project_description}
                onChange={handleChange}
                required
              />

              <input
                type="text"
                name="skills_required"
                placeholder="Skills Required, comma separated"
                value={form.skills_required}
                onChange={handleChange}
              />

              <input
                type="number"
                name="team_size_needed"
                placeholder="Team Size Needed"
                value={form.team_size_needed}
                onChange={handleChange}
              />

              <button type="submit">Create Request</button>
            </form>
          </div>

          <div className="grid">
            {partnerRequests.map((request) => (
              <div className="card" key={request.id}>
                <h2>{request.project_title}</h2>
                <p>{request.project_description}</p>
                <p>
                  <strong>Skills:</strong>{" "}
                  {request.skills_required?.join(", ") || "Not added"}
                </p>
                <p>
                  <strong>Team Size:</strong> {request.team_size_needed || "Not added"}
                </p>
                <p>
                  <strong>Created By:</strong> {request.creator_name}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default PartnerRequests;
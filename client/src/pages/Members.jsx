import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import API from "../services/api";

function Members() {
  const [communities, setCommunities] = useState([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const fetchCommunities = async () => {
    try {
      const res = await API.get("/communities");

      const approvedCommunities = res.data.communities.filter(
        (community) => community.my_status === "approved"
      );

      setCommunities(approvedCommunities);

      if (approvedCommunities.length > 0) {
        setSelectedCommunity(approvedCommunities[0].id);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load communities");
    }
  };

  const fetchMembers = async () => {
    if (!selectedCommunity) return;

    try {
      const res = await API.get(`/communities/${selectedCommunity}/members`, {
        params: {
          search,
        },
      });

      setMembers(res.data.members);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load members");
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [selectedCommunity]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchMembers();
  };

  return (
    <main className="main-content">
      <div className="page-title">
        <h1>Members</h1>
        <p>Discover approved members inside your community.</p>
      </div>

      {message && <p className="message error">{message}</p>}

      {communities.length === 0 ? (
        <p>You are not approved in any community yet.</p>
      ) : (
        <>
          <select
            value={selectedCommunity}
            onChange={(e) => setSelectedCommunity(e.target.value)}
            className="dark-select"
          >
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </select>

          <form className="search-panel" onSubmit={handleSearch}>
            <Search size={18} />
            <input
              placeholder="Search members by name, profession, skill, interest..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>

          <div className="cards-grid">
            {members.map((member) => (
              <div className="member-card" key={member.id}>
                <div className="member-head">
                  <img
                    src={
                      member.profile_photo ||
                      `https://ui-avatars.com/api/?name=${member.name}&background=8b5cf6&color=fff`
                    }
                    alt={member.name}
                    className="large-avatar"
                  />

                  <div>
                    <h3>{member.name}</h3>
                    <p>{member.profession || "No profession added"}</p>
                  </div>
                </div>

                <p className="muted">
                  {member.company_college || "No company / college"} ·{" "}
                  {member.city || "No city"}
                </p>

                <div className="tag-row">
                  <span>{member.networking_status || "Open to Networking"}</span>
                </div>

                <p>
                  <strong>Looking for:</strong>{" "}
                  {member.looking_for || "Not added"}
                </p>

                <p>
                  <strong>Can help with:</strong>{" "}
                  {member.can_help_with || "Not added"}
                </p>

                <div className="skill-list">
                  {member.skills?.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>

                <button className="full-btn">View profile</button>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default Members;
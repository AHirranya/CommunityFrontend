function Profile() {
  return (
    <main className="main-content">
      <div className="page-title">
        <h1>My profile</h1>
        <p>Update your networking profile and availability.</p>
      </div>

      <div className="profile-card">
        <div className="profile-banner"></div>

        <div className="profile-info">
          <img src="https://i.pravatar.cc/120?img=3" alt="profile" />

          <div>
            <h2>Hirranya</h2>
            <p>Student · Sreenidhi University · Hyderabad</p>
          </div>
        </div>

        <div className="profile-form">
          <input placeholder="Profession" defaultValue="Student" />
          <input placeholder="Company / College" defaultValue="Sreenidhi University" />
          <input placeholder="City" defaultValue="Hyderabad" />
          <textarea placeholder="Bio" defaultValue="Building community and networking apps." />
          <input placeholder="Looking For" defaultValue="Internship, Mentorship" />
          <input placeholder="Can Help With" defaultValue="React, Python, AI" />

          <button className="full-btn">Save profile</button>
        </div>
      </div>
    </main>
  );
}

export default Profile;
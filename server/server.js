const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { Pool } = require("pg");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

app.use("/uploads", express.static(uploadDir));

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname.replace(/\s+/g, "-");
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const createToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = header.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Invalid token format" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }

  next();
};

const createNotification = async (userId, type, title, body) => {
  await pool.query(
    `INSERT INTO notifications (user_id, type, title, body)
     VALUES ($1, $2, $3, $4)`,
    [userId, type, title, body]
  );
};

const hasApprovedCommunityAccess = async (userId, communityId) => {
  const result = await pool.query(
    `SELECT *
     FROM community_members
     WHERE user_id = $1
     AND community_id = $2
     AND status = 'approved'`,
    [userId, communityId]
  );

  return result.rows.length > 0;
};

const haveCommonApprovedCommunity = async (userOne, userTwo) => {
  const result = await pool.query(
    `SELECT cm1.community_id
     FROM community_members cm1
     JOIN community_members cm2
     ON cm1.community_id = cm2.community_id
     WHERE cm1.user_id = $1
     AND cm2.user_id = $2
     AND cm1.status = 'approved'
     AND cm2.status = 'approved'`,
    [userOne, userTwo]
  );

  return result.rows.length > 0;
};

const areConnected = async (userOne, userTwo) => {
  const result = await pool.query(
    `SELECT *
     FROM connections
     WHERE status = 'accepted'
     AND (
       requester_id = $1 AND receiver_id = $2
       OR requester_id = $2 AND receiver_id = $1
     )`,
    [userOne, userTwo]
  );

  return result.rows.length > 0;
};

app.get("/", (req, res) => {
  res.json({ message: "Backend is running" });
});

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      message: "Database connected successfully",
      time: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      message: "Database connection failed",
      error: error.message,
    });
  }
});

/* AUTH */

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required",
      });
    }

    const existingUser = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        message: "Email already registered",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    const user = result.rows[0];
    const token = createToken(user);

    res.status(201).json({
      message: "Registration successful",
      token,
      user,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const token = createToken(safeUser);

    res.json({
      message: "Login successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
});

app.get("/api/auth/me", auth, (req, res) => {
  res.json({ user: req.user });
});

/* PROFILE */

app.get("/api/profile/:id", auth, async (req, res) => {
  try {
    const profileId = Number(req.params.id);

    if (profileId !== req.user.id && req.user.role !== "admin") {
      const commonCommunity = await haveCommonApprovedCommunity(req.user.id, profileId);

      if (!commonCommunity) {
        return res.status(403).json({
          message: "You must share an approved community to view this profile",
        });
      }
    }

    const result = await pool.query(
      `SELECT id, name, email, role, profile_photo, profession,
              company_college, city, bio, looking_for, can_help_with,
              skills, interests, career_goals, networking_status, created_at
       FROM users
       WHERE id = $1`,
      [profileId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Profile not found" });
    }

    res.json({ profile: result.rows[0] });
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/profile", auth, async (req, res) => {
  try {
    const {
      profile_photo,
      profession,
      company_college,
      city,
      bio,
      looking_for,
      can_help_with,
      skills,
      interests,
      career_goals,
      networking_status,
    } = req.body;

    const result = await pool.query(
      `UPDATE users
       SET profile_photo = $1,
           profession = $2,
           company_college = $3,
           city = $4,
           bio = $5,
           looking_for = $6,
           can_help_with = $7,
           skills = $8,
           interests = $9,
           career_goals = $10,
           networking_status = $11
       WHERE id = $12
       RETURNING id, name, email, role, profile_photo, profession,
                 company_college, city, bio, looking_for, can_help_with,
                 skills, interests, career_goals, networking_status`,
      [
        profile_photo || null,
        profession || null,
        company_college || null,
        city || null,
        bio || null,
        looking_for || null,
        can_help_with || null,
        skills || [],
        interests || [],
        career_goals || null,
        networking_status || "Open to Networking",
        req.user.id,
      ]
    );

    res.json({
      message: "Profile updated successfully",
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* COMMUNITIES */

app.get("/api/communities", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*,
        CASE
          WHEN cm.status IS NULL THEN 'not_joined'
          ELSE cm.status
        END AS my_status
       FROM communities c
       LEFT JOIN community_members cm
       ON c.id = cm.community_id
       AND cm.user_id = $1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json({ communities: result.rows });
  } catch (error) {
    console.error("Communities fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/communities", auth, adminOnly, async (req, res) => {
  try {
    const { name, category, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Community name is required" });
    }

    const result = await pool.query(
      `INSERT INTO communities (name, category, description, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, category || null, description || null, req.user.id]
    );

    const community = result.rows[0];

    await pool.query(
      `INSERT INTO community_members (community_id, user_id, status)
       VALUES ($1, $2, 'approved')
       ON CONFLICT (community_id, user_id) DO NOTHING`,
      [community.id, req.user.id]
    );

    res.status(201).json({
      message: "Community created successfully",
      community,
    });
  } catch (error) {
    console.error("Community create error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/communities/:id/join", auth, async (req, res) => {
  try {
    const communityId = Number(req.params.id);

    const community = await pool.query("SELECT * FROM communities WHERE id = $1", [
      communityId,
    ]);

    if (community.rows.length === 0) {
      return res.status(404).json({ message: "Community not found" });
    }

    const existing = await pool.query(
      `SELECT *
       FROM community_members
       WHERE community_id = $1
       AND user_id = $2`,
      [communityId, req.user.id]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        message: `Request already exists with status: ${existing.rows[0].status}`,
      });
    }

    const result = await pool.query(
      `INSERT INTO community_members (community_id, user_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING *`,
      [communityId, req.user.id]
    );

    res.status(201).json({
      message: "Join request sent successfully",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Join request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* ADMIN JOIN REQUESTS */

app.get("/api/admin/join-requests", auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cm.id, cm.status, cm.joined_at,
              u.id AS user_id, u.name AS user_name, u.email,
              c.id AS community_id, c.name AS community_name
       FROM community_members cm
       JOIN users u ON cm.user_id = u.id
       JOIN communities c ON cm.community_id = c.id
       WHERE cm.status = 'pending'
       ORDER BY cm.joined_at DESC`
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error("Join requests fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/admin/join-requests/:id/approve", auth, adminOnly, async (req, res) => {
  try {
    const requestId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE community_members
       SET status = 'approved'
       WHERE id = $1
       RETURNING *`,
      [requestId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Join request not found" });
    }

    await createNotification(
      result.rows[0].user_id,
      "community_join_approved",
      "Community Join Approved",
      "Your community join request has been approved."
    );

    res.json({
      message: "Join request approved",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Approve request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/admin/join-requests/:id/reject", auth, adminOnly, async (req, res) => {
  try {
    const requestId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE community_members
       SET status = 'rejected'
       WHERE id = $1
       RETURNING *`,
      [requestId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Join request not found" });
    }

    await createNotification(
      result.rows[0].user_id,
      "community_join_rejected",
      "Community Join Rejected",
      "Your community join request was rejected."
    );

    res.json({
      message: "Join request rejected",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Reject request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* MEMBERS */

app.get("/api/communities/:id/members", auth, async (req, res) => {
  try {
    const communityId = Number(req.params.id);

    const allowed = await hasApprovedCommunityAccess(req.user.id, communityId);

    if (!allowed && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only approved community members can view members",
      });
    }

    const { search, filter } = req.query;

    let query = `
      SELECT u.id, u.name, u.email, u.profile_photo, u.profession,
             u.company_college, u.city, u.bio, u.looking_for,
             u.can_help_with, u.skills, u.interests, u.networking_status
      FROM community_members cm
      JOIN users u ON cm.user_id = u.id
      WHERE cm.community_id = $1
      AND cm.status = 'approved'
    `;

    const values = [communityId];

    if (search) {
      values.push(`%${search}%`);
      query += `
        AND (
          LOWER(u.name) LIKE LOWER($${values.length})
          OR LOWER(u.profession) LIKE LOWER($${values.length})
          OR LOWER(u.company_college) LIKE LOWER($${values.length})
          OR LOWER(u.city) LIKE LOWER($${values.length})
          OR EXISTS (
            SELECT 1 FROM unnest(u.skills) skill
            WHERE LOWER(skill) LIKE LOWER($${values.length})
          )
          OR EXISTS (
            SELECT 1 FROM unnest(u.interests) interest
            WHERE LOWER(interest) LIKE LOWER($${values.length})
          )
        )
      `;
    }

    if (filter) {
      values.push(`%${filter}%`);
      query += ` AND LOWER(u.profession) LIKE LOWER($${values.length})`;
    }

    query += " ORDER BY u.name ASC";

    const result = await pool.query(query, values);

    res.json({ members: result.rows });
  } catch (error) {
    console.error("Members fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* CONNECTIONS */

app.post("/api/connections/:receiverId", auth, async (req, res) => {
  try {
    const receiverId = Number(req.params.receiverId);

    if (receiverId === req.user.id) {
      return res.status(400).json({ message: "You cannot connect with yourself" });
    }

    const commonCommunity = await haveCommonApprovedCommunity(req.user.id, receiverId);

    if (!commonCommunity) {
      return res.status(403).json({
        message: "You must share an approved community to connect",
      });
    }

    const existing = await pool.query(
      `SELECT *
       FROM connections
       WHERE requester_id = $1 AND receiver_id = $2
       OR requester_id = $2 AND receiver_id = $1`,
      [req.user.id, receiverId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({
        message: `Connection already exists with status: ${existing.rows[0].status}`,
      });
    }

    const result = await pool.query(
      `INSERT INTO connections (requester_id, receiver_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING *`,
      [req.user.id, receiverId]
    );

    await createNotification(
      receiverId,
      "connection_request",
      "New Connection Request",
      `${req.user.name} sent you a connection request.`
    );

    res.status(201).json({
      message: "Connection request sent",
      connection: result.rows[0],
    });
  } catch (error) {
    console.error("Connection request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/connections/requests", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.status, c.created_at,
              u.id AS requester_id, u.name, u.email, u.profession, u.company_college
       FROM connections c
       JOIN users u ON c.requester_id = u.id
       WHERE c.receiver_id = $1
       AND c.status = 'pending'
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error("Connection requests error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/connections/:id/accept", auth, async (req, res) => {
  try {
    const connectionId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE connections
       SET status = 'accepted'
       WHERE id = $1
       AND receiver_id = $2
       RETURNING *`,
      [connectionId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    await createNotification(
      result.rows[0].requester_id,
      "connection_accepted",
      "Connection Accepted",
      `${req.user.name} accepted your connection request.`
    );

    res.json({
      message: "Connection accepted",
      connection: result.rows[0],
    });
  } catch (error) {
    console.error("Accept connection error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/connections/:id/reject", auth, async (req, res) => {
  try {
    const connectionId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE connections
       SET status = 'rejected'
       WHERE id = $1
       AND receiver_id = $2
       RETURNING *`,
      [connectionId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Connection request not found" });
    }

    res.json({
      message: "Connection rejected",
      connection: result.rows[0],
    });
  } catch (error) {
    console.error("Reject connection error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/connections", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.created_at,
              u.id AS user_id, u.name, u.email, u.profile_photo,
              u.profession, u.company_college, u.city
       FROM connections c
       JOIN users u
       ON u.id = CASE
         WHEN c.requester_id = $1 THEN c.receiver_id
         ELSE c.requester_id
       END
       WHERE c.status = 'accepted'
       AND (c.requester_id = $1 OR c.receiver_id = $1)
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json({ connections: result.rows });
  } catch (error) {
    console.error("Connections fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* MESSAGES + FILE UPLOAD */

app.post("/api/upload", auth, upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

  res.json({
    message: "File uploaded successfully",
    file_url: fileUrl,
  });
});

app.get("/api/messages/:userId", auth, async (req, res) => {
  try {
    const otherUserId = Number(req.params.userId);

    const connected = await areConnected(req.user.id, otherUserId);

    if (!connected) {
      return res.status(403).json({
        message: "You can message only accepted connections",
      });
    }

    await pool.query(
      `UPDATE messages
       SET is_read = TRUE
       WHERE sender_id = $1
       AND receiver_id = $2`,
      [otherUserId, req.user.id]
    );

    const result = await pool.query(
      `SELECT *
       FROM messages
       WHERE sender_id = $1 AND receiver_id = $2
       OR sender_id = $2 AND receiver_id = $1
       ORDER BY created_at ASC`,
      [req.user.id, otherUserId]
    );

    res.json({ messages: result.rows });
  } catch (error) {
    console.error("Messages fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/messages/:userId", auth, async (req, res) => {
  try {
    const receiverId = Number(req.params.userId);
    const { body, file_url } = req.body;

    const connected = await areConnected(req.user.id, receiverId);

    if (!connected) {
      return res.status(403).json({
        message: "You can message only accepted connections",
      });
    }

    if (!body && !file_url) {
      return res.status(400).json({
        message: "Message or file is required",
      });
    }

    const result = await pool.query(
      `INSERT INTO messages (sender_id, receiver_id, body, file_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, receiverId, body || null, file_url || null]
    );

    await createNotification(
      receiverId,
      "new_message",
      "New Message",
      `${req.user.name} sent you a message.`
    );

    res.status(201).json({
      message: "Message sent",
      chatMessage: result.rows[0],
    });
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* COFFEE CHATS */

app.post("/api/coffee-chats/:receiverId", auth, async (req, res) => {
  try {
    const receiverId = Number(req.params.receiverId);
    const { duration_minutes, purpose } = req.body;

    const commonCommunity = await haveCommonApprovedCommunity(req.user.id, receiverId);

    if (!commonCommunity) {
      return res.status(403).json({
        message: "You must share an approved community to request coffee chat",
      });
    }

    if (![15, 30, 45].includes(Number(duration_minutes))) {
      return res.status(400).json({
        message: "Duration must be 15, 30, or 45 minutes",
      });
    }

    if (!purpose) {
      return res.status(400).json({ message: "Purpose is required" });
    }

    const result = await pool.query(
      `INSERT INTO coffee_chats (requester_id, receiver_id, duration_minutes, purpose)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, receiverId, duration_minutes, purpose]
    );

    await createNotification(
      receiverId,
      "coffee_chat_requested",
      "Coffee Chat Requested",
      `${req.user.name} requested a coffee chat.`
    );

    res.status(201).json({
      message: "Coffee chat request sent",
      coffeeChat: result.rows[0],
    });
  } catch (error) {
    console.error("Coffee chat request error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/coffee-chats", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cc.*,
              requester.name AS requester_name,
              receiver.name AS receiver_name
       FROM coffee_chats cc
       JOIN users requester ON cc.requester_id = requester.id
       JOIN users receiver ON cc.receiver_id = receiver.id
       WHERE cc.requester_id = $1
       OR cc.receiver_id = $1
       ORDER BY cc.created_at DESC`,
      [req.user.id]
    );

    res.json({ coffeeChats: result.rows });
  } catch (error) {
    console.error("Coffee chats fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/coffee-chats/:id/accept", auth, async (req, res) => {
  try {
    const coffeeChatId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE coffee_chats
       SET status = 'accepted'
       WHERE id = $1
       AND receiver_id = $2
       RETURNING *`,
      [coffeeChatId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Coffee chat request not found" });
    }

    await createNotification(
      result.rows[0].requester_id,
      "coffee_chat_accepted",
      "Coffee Chat Accepted",
      `${req.user.name} accepted your coffee chat request.`
    );

    res.json({
      message: "Coffee chat accepted",
      coffeeChat: result.rows[0],
    });
  } catch (error) {
    console.error("Accept coffee chat error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/coffee-chats/:id/reject", auth, async (req, res) => {
  try {
    const coffeeChatId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE coffee_chats
       SET status = 'rejected'
       WHERE id = $1
       AND receiver_id = $2
       RETURNING *`,
      [coffeeChatId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Coffee chat request not found" });
    }

    res.json({
      message: "Coffee chat rejected",
      coffeeChat: result.rows[0],
    });
  } catch (error) {
    console.error("Reject coffee chat error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* PARTNER REQUESTS */

app.post("/api/partner-requests", auth, async (req, res) => {
  try {
    const {
      community_id,
      project_title,
      project_description,
      skills_required,
      team_size_needed,
    } = req.body;

    const allowed = await hasApprovedCommunityAccess(req.user.id, community_id);

    if (!allowed && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only approved community members can create partner requests",
      });
    }

    const result = await pool.query(
      `INSERT INTO partner_requests
       (creator_id, community_id, project_title, project_description, skills_required, team_size_needed)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.user.id,
        community_id,
        project_title,
        project_description,
        skills_required || [],
        team_size_needed || null,
      ]
    );

    res.status(201).json({
      message: "Partner request created",
      partnerRequest: result.rows[0],
    });
  } catch (error) {
    console.error("Partner request create error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/partner-requests", auth, async (req, res) => {
  try {
    const communityId = Number(req.query.community_id);

    const allowed = await hasApprovedCommunityAccess(req.user.id, communityId);

    if (!allowed && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only approved community members can view partner requests",
      });
    }

    const result = await pool.query(
      `SELECT pr.*, u.name AS creator_name, u.profession AS creator_profession
       FROM partner_requests pr
       JOIN users u ON pr.creator_id = u.id
       WHERE pr.community_id = $1
       ORDER BY pr.created_at DESC`,
      [communityId]
    );

    res.json({ partnerRequests: result.rows });
  } catch (error) {
    console.error("Partner requests fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* RECOMMENDATIONS */

app.get("/api/recommendations/:communityId", auth, async (req, res) => {
  try {
    const communityId = Number(req.params.communityId);

    const allowed = await hasApprovedCommunityAccess(req.user.id, communityId);

    if (!allowed && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only approved community members can view recommendations",
      });
    }

    const meResult = await pool.query(
      `SELECT skills, interests, looking_for, can_help_with
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    const me = meResult.rows[0];

    const result = await pool.query(
      `SELECT u.id, u.name, u.profile_photo, u.profession, u.company_college,
              u.city, u.looking_for, u.can_help_with, u.skills, u.interests,
              u.networking_status
       FROM community_members cm
       JOIN users u ON cm.user_id = u.id
       WHERE cm.community_id = $1
       AND cm.status = 'approved'
       AND u.id != $2`,
      [communityId, req.user.id]
    );

    const mySkills = me.skills || [];
    const myInterests = me.interests || [];

    const recommendations = result.rows
      .map((member) => {
        let score = 0;

        const memberSkills = member.skills || [];
        const memberInterests = member.interests || [];

        memberSkills.forEach((skill) => {
          if (mySkills.map((s) => s.toLowerCase()).includes(skill.toLowerCase())) {
            score += 10;
          }
        });

        memberInterests.forEach((interest) => {
          if (
            myInterests.map((i) => i.toLowerCase()).includes(interest.toLowerCase())
          ) {
            score += 10;
          }
        });

        if (me.looking_for && member.can_help_with) {
          score += 15;
        }

        if (me.can_help_with && member.looking_for) {
          score += 15;
        }

        return {
          ...member,
          recommendation_score: score,
        };
      })
      .sort((a, b) => b.recommendation_score - a.recommendation_score);

    res.json({ recommendations });
  } catch (error) {
    console.error("Recommendations error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

/* NOTIFICATIONS */

app.get("/api/notifications", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ notifications: result.rows });
  } catch (error) {
    console.error("Notifications fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/notifications/:id/read", auth, async (req, res) => {
  try {
    const notificationId = Number(req.params.id);

    const result = await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1
       AND user_id = $2
       RETURNING *`,
      [notificationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({
      message: "Notification marked as read",
      notification: result.rows[0],
    });
  } catch (error) {
    console.error("Notification read error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
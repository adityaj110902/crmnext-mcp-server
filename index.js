import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

let tokenCache = null;

// 🔐 AUTH FUNCTION
async function getToken() {
  if (tokenCache) return tokenCache;

  const res = await fetch(process.env.AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      username: process.env.USERNAME,
      password: process.env.PASSWORD
    })
  });

  const data = await res.json();
  tokenCache = data.token;

  return tokenCache;
}

// 📊 TOOL: GET ACCOUNTS
async function getAccounts() {
  const token = await getToken();

  const res = await fetch(process.env.ACCOUNTS_API, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const data = await res.json();

  // Normalize for LLM
  return {
    accounts: data.map(acc => ({
      id: acc.accountid,
      name: acc.name,
      email: acc.email
    }))
  };
}

// 👇 ADD THIS ABOVE your POST /mcp

app.get("/mcp", (req, res) => {
  res.json({
    name: "CRMNEXT MCP Server",
    version: "1.0.0",
    tools: [
      {
        name: "get_accounts",
        description: "Fetch customer accounts",
        input_schema: {
          type: "object",
          properties: {}
        }
      }
    ]
  });
});

// 🧠 MCP ENDPOINT
app.post("/mcp", async (req, res) => {
  const { tool, input } = req.body;

  try {
    if (tool === "get_accounts") {
      const result = await getAccounts();
      return res.json({ result });
    }

    res.status(400).json({ error: "Unknown tool" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🌐 START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`MCP Server running on port ${PORT}`);
});
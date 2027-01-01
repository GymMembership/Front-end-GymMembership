export async function signIn(email, password, request) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  const user = data.user || data;
  const backendRole = String(user.role || "").toLowerCase();
  const role = backendRole === "member" ? "user" : backendRole;
  if (!["user", "admin"].includes(role)) {
    throw new Error("Your account has an unsupported role.");
  }

  const token = data.access_token || data.accessToken || data.token;
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("The GymCare API did not return an access token.");
  }

  return {
    user: {
      id: user.id,
      name: user.displayName || user.full_name || user.name || email.split("@")[0],
      email: user.email || email,
      role
    },
    dashboardRole: role,
    token
  };
}

export async function registerUser(name, email, password, request) {
  const data = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ full_name: name, email, password })
  });
  const user = data.user || data;
  if (!["member", "user"].includes(String(user.role || "").toLowerCase())) {
    throw new Error("Public registration can only create User accounts.");
  }

  const token = data.access_token || data.accessToken || data.token;
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("The GymCare API did not return an access token.");
  }

  return {
    user: {
      id: user.id,
      name: user.displayName || user.full_name || user.name || name,
      email: user.email || email,
      role: "user"
    },
    dashboardRole: "user",
    token
  };
}

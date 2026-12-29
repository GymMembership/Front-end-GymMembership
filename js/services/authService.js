export async function signIn(email, password, request) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  const user = data.user || data;
  const role = String(user.role || "").toLowerCase();
  if (!["user", "admin"].includes(role)) {
    throw new Error("Your account has an unsupported role.");
  }

  const token = data.accessToken || data.token;
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("The GymCare API did not return an access token.");
  }

  return {
    user: {
      name: user.displayName || user.name || email.split("@")[0],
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
    body: JSON.stringify({ name, email, password, role: "user" })
  });
  const user = data.user || data;
  if (String(user.role || "").toLowerCase() !== "user") {
    throw new Error("Public registration can only create User accounts.");
  }

  const token = data.accessToken || data.token;
  if (typeof token !== "string" || !token.trim()) {
    throw new Error("The GymCare API did not return an access token.");
  }

  return {
    user: {
      name: user.displayName || user.name || name,
      email: user.email || email,
      role: "user"
    },
    dashboardRole: "user",
    token
  };
}

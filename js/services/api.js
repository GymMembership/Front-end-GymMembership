import { API_BASE_URL } from "../config/appConfig.js";


export async function requestJson(path, options = {}, authToken = "") {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error("Cannot reach the GymCare API. Check that the server is running and try again.");
  }

  const text = await response.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("The GymCare API returned an invalid response.");
    }
  }

  if (!response.ok) {
    const error = new Error(
      response.status === 401
        ? "Your session is invalid or has expired. Please sign in again."
        : response.status === 403
          ? "You do not have permission to access this resource."
          : data.message || `Request failed (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

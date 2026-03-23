"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL || "http://localhost:8080";

type AuthActionState = {
  error?: string;
} | null;

const isSecureCookie = process.env.NODE_ENV !== "development";

export async function login(prevState: AuthActionState, formData: FormData) {
  void prevState;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { error: "Username and password are required." };
  }

  try {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      // Mock fallback if API is not yet ready, so we can test the UI
      if (process.env.NODE_ENV === "development" && res.status === 404) {
        console.warn("Mocking login because API endpoint is not found.");
        const mockJwt = "mock-jwt-token-for-" + username;
        const cookieStore = await cookies();
        cookieStore.set("auth_token", mockJwt, {
          httpOnly: true,
          secure: isSecureCookie,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7, // 1 week
        });
        redirect("/c");
      }
      
      const errorData = await res.json().catch(() => ({}));
      return { error: errorData.error || "Login failed" };
    }

    const data = await res.json();
    const token = data.token; // Assuming the backend returns { token: "..." }

    if (token) {
      const cookieStore = await cookies();
      cookieStore.set("auth_token", token, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });
    }

  } catch {
    // Mock fallback if connection fails completely (e.g. backend down)
    if (process.env.NODE_ENV === "development") {
      console.warn("Mocking login because backend connection failed.");
      const mockJwt = "mock-jwt-token-for-" + username;
      const cookieStore = await cookies();
      cookieStore.set("auth_token", mockJwt, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });
      redirect("/c");
    }
    return { error: "Network error occurred." };
  }

  redirect("/c");
}

export async function register(prevState: AuthActionState, formData: FormData) {
  void prevState;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const displayName = formData.get("displayName") as string;

  if (!username || !password) {
    return { error: "Username and password are required." };
  }

  try {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, display_name: displayName }),
    });

    if (!res.ok) {
       // Mock fallback
       if (process.env.NODE_ENV === "development" && res.status === 404) {
        console.warn("Mocking register because API endpoint is not found.");
        const mockJwt = "mock-jwt-token-for-" + username;
        const cookieStore = await cookies();
        cookieStore.set("auth_token", mockJwt, {
          httpOnly: true,
          secure: isSecureCookie,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7, // 1 week
        });
        redirect("/c");
      }
      
      const errorData = await res.json().catch(() => ({}));
      return { error: errorData.error || "Registration failed" };
    }

    const data = await res.json();
    const token = data.token; 

    if (token) {
      const cookieStore = await cookies();
      cookieStore.set("auth_token", token, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });
    }

  } catch {
     // Mock fallback
     if (process.env.NODE_ENV === "development") {
      console.warn("Mocking register because backend connection failed.");
      const mockJwt = "mock-jwt-token-for-" + username;
      const cookieStore = await cookies();
      cookieStore.set("auth_token", mockJwt, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 1 week
      });
      redirect("/c");
    }
    return { error: "Network error occurred." };
  }

  redirect("/c");
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_token");
  redirect("/");
}

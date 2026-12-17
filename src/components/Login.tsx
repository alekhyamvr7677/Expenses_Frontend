
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from '../services/AuthService'

export default function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      await loginUser({ username, password });
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Invalid username or password"
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md bg-gray-900 p-8 rounded-xl space-y-5"
      >
        <h1 className="text-2xl font-bold text-white">Welcome Back</h1>

        <input
          className="w-full p-3 rounded bg-gray-800 text-white"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <input
          className="w-full p-3 rounded bg-gray-800 text-white"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p className="text-red-400">{error}</p>}

        <button className="w-full bg-blue-600 text-white p-3 rounded">
          Login
        </button>

        <p className="text-gray-400 text-center">
          Don't have an account? <Link to="/register" className="text-blue-400">Register</Link>
        </p>
      </form>
    </div>
  );
}

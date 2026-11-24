import { useState } from "react";
import { api } from "../lib/api";

const inputClass =
  "w-full px-4 py-3 border border-gray-300 rounded-[5px] focus:outline-none focus:ring-2 focus:ring-[#3212a5]";

function LoginModal({ onClose, onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await api.login(username, password);
      onLoginSuccess(result.admin);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);    
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        className="modal-content bg-[#f2f0ec] rounded-[8px] shadow-2xl w-full max-w-md p-8 relative border-t-4 border-[#0ac5e6]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-4 top-3 text-[#1b2d5f] hover:text-[#3212a5] text-2xl"
        >
          &times;
        </button>

        <div className="text-center mb-6">
          <h2 id="login-title" className="text-2xl font-bold text-[#0f065e]">
            Admin Login
          </h2>
          <p className="text-[#1b2d5f]/70 text-sm mt-2">
            Sign in to manage customer testimonials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="username"
              className="block font-bold mb-2 text-[#1b2d5f]"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              maxLength={100}
              className={inputClass}
              placeholder="Enter admin username"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block font-bold mb-2 text-[#1b2d5f]"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              maxLength={200}
              className={inputClass}
              placeholder="Enter admin password"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="bg-red-50 text-red-700 p-3 rounded-[5px] text-sm"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3212a5] hover:bg-[#1f0a6b] text-white font-semibold py-3 rounded-[5px] transition-colors"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginModal;

import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";

export const Login: React.FC = () => {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email, password);
      navigate(redirect);
    } catch (err: any) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      title="Welcome back."
      description="Sign in to find your next ride, catch up on messages, and keep your plans moving."
    >
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="auth-alert" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        <Input
          label="Email Address"
          type="email"
          id="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div>
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="password" className="font-semibold text-slate-700">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            type="password"
            id="password"
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full gap-2" loading={loading}>
          Sign In <ArrowRight size={16} />
        </Button>
      </form>
      <p className="auth-footer">
        New to RideSync? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  );
};

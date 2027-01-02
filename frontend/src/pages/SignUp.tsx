import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";

export const SignUp: React.FC = () => {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signUp(email, password, fullName);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 5000);
    } catch (err: any) {
      setError(err.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      title="Make room for more."
      description="Create your account and start sharing journeys, whether you're driving or coming along."
    >
      {success ? (
        <div className="auth-success" role="status">
          <CheckCircle size={36} />
          <h2>Registration Successful!</h2>
          <p>
            Your account is ready. Log in with <strong>{email}</strong> to
            continue. If email verification is enabled, check your inbox first.
          </p>
          <Link to="/login">
            Go to Login <ArrowRight size={15} className="ml-2" />
          </Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="auth-alert" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            <Input
              label="Full Name"
              id="fullName"
              required
              autoComplete="name"
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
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
            <Input
              label="Password"
              type="password"
              id="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-[11px] leading-relaxed text-slate-400 -mt-2">
              Use a password you don't use for other accounts.
            </p>
            <Button type="submit" className="w-full gap-2" loading={loading}>
              Sign Up <ArrowRight size={16} />
            </Button>
          </form>
          <p className="auth-footer">
            Already part of the journey? <Link to="/login">Log in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
};

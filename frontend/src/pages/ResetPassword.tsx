import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { backend } from "../lib/backend";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { AuthLayout } from "../components/AuthLayout";
import { AlertCircle, CheckCircle } from "lucide-react";

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const token = new URLSearchParams(window.location.search).get("token");
  const isResetting = Boolean(token);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: resetError } = await backend.auth.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSuccess(true);
      setMessage(
        `A password reset link has been sent to ${email}. Check your inbox!`,
      );
    } catch (err: any) {
      setError(err.message || "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { error: updateError } = await backend.auth.resetPassword({
        token: token!,
        newPassword: password,
      });
      if (updateError) throw updateError;
      setSuccess(true);
      setMessage(
        "Your password has been successfully updated! Redirecting to login...",
      );
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={isResetting ? "A fresh start." : "Let's get you back in."}
      description={
        isResetting
          ? "Choose a new password to keep your journeys secure."
          : "Enter your email and we'll send you a link to reset your password."
      }
    >
      {success ? (
        <div className="auth-success" role="status">
          <CheckCircle size={36} />
          <h2>You're all set.</h2>
          <p>{message}</p>
          {!isResetting && <Link to="/login">Back to Login</Link>}
        </div>
      ) : (
        <>
          <form
            onSubmit={isResetting ? handleUpdatePassword : handleRequestReset}
          >
            {error && (
              <div className="auth-alert" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            {isResetting ? (
              <Input
                label="New Password"
                type="password"
                id="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            ) : (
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
            )}
            <Button type="submit" className="w-full" loading={loading}>
              {isResetting ? "Update Password" : "Send Reset Link"}
            </Button>
          </form>
          <p className="auth-footer">
            Remember your password? <Link to="/login">Log in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
};

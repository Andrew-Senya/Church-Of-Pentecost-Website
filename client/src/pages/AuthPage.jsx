import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { gooeyToast } from "goey-toast";

export default function AuthPage({ mode }) {
  const registerMode = mode === "register";
  const { member, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  if (member) return <Navigate to="/member" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await (registerMode ? register(values) : login(values));
      gooeyToast.success(registerMode ? "Account created" : "Welcome back", {
        description: registerMode
          ? "Your Pentecost member account is ready."
          : "You are now signed in.",
      });
      navigate(location.state?.from || "/member", { replace: true });
    } catch (error) {
      setStatus(error.message);
      gooeyToast.error(
        registerMode ? "Registration failed" : "Sign-in failed",
        { description: error.message },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-page__welcome">
        <p className="eyebrow eyebrow--light">
          <span /> Pentecost members
        </p>
        <h1>{registerMode ? "Join the church family." : "Welcome back."}</h1>
        <p>
          {registerMode
            ? "Create your account to receive church messages and manage your giving securely."
            : "Sign in to read church messages, give your tithe or offering, and view your contribution history."}
        </p>
        <div className="auth-page__benefits">
          <span>
            <Mail /> Receive ministry messages
          </span>
          <span>
            <LockKeyhole /> Secure member giving
          </span>
        </div>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <h2>
          {registerMode ? "Create your member account" : "Member sign in"}
        </h2>
        <p>
          {registerMode
            ? "Already registered?"
            : "New to the member community?"}{" "}
          <Link to={registerMode ? "/login" : "/register"}>
            {registerMode ? "Sign in" : "Create an account"}
          </Link>
        </p>
        {registerMode && (
          <>
            <label>
              Full name
              <div className="field">
                <UserRound />
                <input
                  name="fullName"
                  required
                  minLength="2"
                  autoComplete="name"
                  placeholder="Your full name"
                />
              </div>
            </label>
            <label>
              Phone number <small>(for church SMS updates)</small>
              <div className="field">
                <Phone />
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="055 123 4567"
                  required
                />
              </div>
            </label>
          </>
        )}
        <label>
          Email address
          <div className="field">
            <Mail />
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </div>
        </label>
        <label>
          Password
          <div className="field">
            <LockKeyhole />
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              minLength="8"
              required
              autoComplete={registerMode ? "new-password" : "current-password"}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        <button className="button button--primary" disabled={busy}>
          {busy ? "Please wait…" : registerMode ? "Create account" : "Sign in"}
        </button>
        {status && (
          <p className="auth-form__error" role="alert">
            {status}
          </p>
        )}
        <small className="auth-form__privacy">
          Your details are used only for your church membership experience.
        </small>
      </form>
    </main>
  );
}

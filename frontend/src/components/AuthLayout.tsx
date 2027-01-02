import React from "react";
import { Leaf } from "lucide-react";
import { JourneyIllustration } from "./JourneyIllustration";

export const AuthLayout: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="auth-page">
    <div className="auth-layout">
      <aside className="auth-story" aria-label="Shared journeys with RideSync">
        <span className="eyebrow">
          <span className="status-dot" /> Go together. Get more from the
          journey.
        </span>
        <h2>
          Your next chapter
          <br />
          is a shared ride away.
        </h2>
        <p>
          Everyday commutes or weekend escapes. Find your way with a little good
          company.
        </p>
        <JourneyIllustration className="journey-illustration" />
        <span className="auth-story-note">
          <Leaf size={15} /> A lighter way to get where you're going.
        </span>
      </aside>
      <section className="auth-content">
        <span className="eyebrow">Your journey, connected</span>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </section>
    </div>
  </div>
);

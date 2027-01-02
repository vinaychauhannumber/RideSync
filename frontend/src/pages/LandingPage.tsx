import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDot,
  Leaf,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { JourneyIllustration } from "../components/JourneyIllustration";

const routes = [
  { from: "Delhi", to: "Jaipur", label: "A change of scenery", theme: "sand" },
  { from: "Mumbai", to: "Pune", label: "Beyond the everyday", theme: "green" },
  {
    from: "Bengaluru",
    to: "Mysuru",
    label: "Take the scenic way",
    theme: "blue",
  },
];
const faq = [
  [
    "How do I book a ride?",
    "Enter your route, travel date, and number of passengers. Choose a ride, check the pickup details, and send a booking request. Your driver can accept it, or you can book immediately when instant booking is available.",
  ],
  [
    "How do I pay for my ride?",
    "RideSync helps you share travel costs. Agree on the price shown in the ride details and pay your driver directly. Payment arrangements can be discussed in your ride's chat.",
  ],
  [
    "Can I cancel my booking?",
    "Yes. Open your rides to cancel a booking. Please let your driver know as early as possible so someone else can use the seat.",
  ],
  [
    "Who can see my live location?",
    "Location sharing is optional. When you enable it for a ride, the driver and accepted passengers on that ride can use it to coordinate pickup.",
  ],
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [seats, setSeats] = useState("1");
  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const routeUrl = (from: string, to: string) =>
    `/rides/search-results?${new URLSearchParams({ from, to, passengers: "1" })}`;
  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(
      `/rides/search-results?${new URLSearchParams({ from: source.trim(), to: destination.trim(), date, passengers: seats })}`,
    );
  };
  const offerLink = user ? "/create-ride" : "/login?redirect=/create-ride";

  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="page-container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="status-dot" /> A better way to go together
            </span>
            <h1 id="hero-title">
              Good company.
              <br />
              <span>Better journeys.</span>
            </h1>
            <p>
              Going the same way? Share a ride, split the cost, and make the
              journey part of the adventure.
            </p>
            <div className="hero-actions">
              <a href="#find-your-ride" className="action-primary">
                Find your ride <ArrowRight size={18} />
              </a>
              <Link to={offerLink} className="action-text">
                <Plus size={18} /> Offer a seat
              </Link>
            </div>
            <div className="hero-reassurance">
              <span>
                <Check size={15} /> Shared travel costs
              </span>
              <span>
                <Check size={15} /> Your route, your choice
              </span>
            </div>
          </div>
          <div className="hero-art">
            <div className="illustration-caption">
              <Leaf size={16} /> More shared journeys. Fewer cars.
            </div>
            <JourneyIllustration className="journey-illustration" />
            <div className="journey-caption">
              <span className="caption-icon">
                <Users size={21} />
              </span>
              <div>
                <strong>A little company goes a long way.</strong>
                <span>Make room for a better commute.</span>
              </div>
              <ArrowUpRight size={20} />
            </div>
          </div>
        </div>
        <div className="page-container search-container" id="find-your-ride">
          <div className="ride-search-card">
            <div className="search-heading">
              <h2>Where are you heading?</h2>
              <span>Find a seat on a shared journey.</span>
            </div>
            <form className="ride-search-form" onSubmit={handleSearch}>
              <div className="search-field">
                <CircleDot size={19} />
                <div>
                  <label htmlFor="ride-from">Leaving from</label>
                  <input
                    id="ride-from"
                    required
                    autoComplete="off"
                    placeholder="Your departure city"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                  />
                </div>
              </div>
              <div className="search-field">
                <MapPin size={20} />
                <div>
                  <label htmlFor="ride-to">Going to</label>
                  <input
                    id="ride-to"
                    required
                    autoComplete="off"
                    placeholder="Your destination"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                </div>
              </div>
              <div className="search-field date-field">
                <CalendarDays size={20} />
                <div>
                  <label htmlFor="ride-date">Travel date</label>
                  <input
                    id="ride-date"
                    type="date"
                    required
                    min={minDate}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="search-field passenger-field">
                <Users size={20} />
                <div>
                  <label htmlFor="ride-passengers">Passengers</label>
                  <select
                    id="ride-passengers"
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option value={n} key={n}>
                        {n} {n === 1 ? "passenger" : "passengers"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button className="action-primary search-submit" type="submit">
                <Search size={18} /> Search rides
              </button>
            </form>
            <div className="route-suggestions">
              <span>Try a route</span>
              {routes.map((route) => (
                <button
                  type="button"
                  key={route.from}
                  onClick={() => {
                    setSource(route.from);
                    setDestination(route.to);
                    document.getElementById("ride-date")?.focus();
                  }}
                >
                  {route.from} <ArrowRight size={12} /> {route.to}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        className="home-benefits page-container"
        aria-label="Why share a ride?"
      >
        {[
          {
            icon: Wallet,
            title: "Spend less on the way",
            text: "Split the journey's cost, not the experience.",
          },
          {
            icon: MessageCircle,
            title: "Plan the pickup together",
            text: "A quick chat keeps everyone on the same page.",
          },
          {
            icon: Leaf,
            title: "Make every seat count",
            text: "Share the road and leave a little lighter.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div className="benefit" key={title}>
            <span className="benefit-icon">
              <Icon size={23} strokeWidth={1.6} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section
        className="home-section page-container"
        aria-labelledby="routes-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">A new way from A to B</span>
            <h2 id="routes-title">Your next journey starts here.</h2>
          </div>
          <Link to="/find-ride" className="action-text">
            Explore rides <ArrowRight size={17} />
          </Link>
        </div>
        <div className="route-grid">
          {routes.map((route, index) => (
            <Link
              className={`route-card route-${route.theme}`}
              to={routeUrl(route.from, route.to)}
              key={route.from}
            >
              <div className="route-landscape" aria-hidden="true">
                <span className="landscape-sun" />
                <span className="landscape-hill hill-one" />
                <span className="landscape-hill hill-two" />
                <span className="landscape-road" />
                <span className="route-number">0{index + 1}</span>
              </div>
              <div className="route-card-content">
                <span className="route-label">{route.label}</span>
                <div>
                  <h3>
                    {route.from} <ArrowRight size={18} /> {route.to}
                  </h3>
                  <span className="route-arrow">
                    <ArrowUpRight size={20} />
                  </span>
                </div>
                <p>Explore rides on this route</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="how-section"
        id="how-it-works"
        aria-labelledby="how-title"
      >
        <div className="page-container how-grid">
          <div>
            <span className="eyebrow">Less planning. More going.</span>
            <h2 id="how-title">
              A shared ride.
              <br />
              Three simple steps.
            </h2>
            <p>
              From the first search to the last turn, keep your journey together
              in one place.
            </p>
            <Link to="/find-ride" className="action-text">
              Let's find your ride <ArrowRight size={17} />
            </Link>
          </div>
          <div className="steps">
            {[
              {
                title: "Find your way",
                text: "Tell us where you're going and choose a ride that fits your plans.",
                icon: Search,
              },
              {
                title: "Book and say hello",
                text: "Request a seat, then chat with your driver to arrange the pickup.",
                icon: MessageCircle,
              },
              {
                title: "Meet up. Head out.",
                text: "Share your location when you choose, find each other, and enjoy the journey.",
                icon: MapPin,
              },
            ].map(({ title, text, icon: Icon }, index) => (
              <div className="step" key={title}>
                <span className="step-marker">0{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
                <Icon size={23} strokeWidth={1.5} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="home-section page-container faq-grid"
        aria-labelledby="faq-title"
      >
        <div>
          <span className="eyebrow">Before you buckle up</span>
          <h2 id="faq-title">A few good questions.</h2>
          <p>Everything you need to get going.</p>
        </div>
        <div className="faq-list">
          {faq.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ChevronDown size={18} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="page-container">
        <div className="driver-banner">
          <div>
            <span className="eyebrow">Already making the trip?</span>
            <h2>Good journeys have room for more.</h2>
            <p>Offer your spare seats and share the cost of getting there.</p>
          </div>
          <Link to={offerLink} className="action-primary">
            Offer a ride <Plus size={18} />
          </Link>
        </div>
      </section>
      <footer className="home-footer page-container">
        <div>
          <Link to="/" className="footer-brand">
            RideSync
            <span className="status-dot" />
          </Link>
          <p>A better way to go together.</p>
        </div>
        <div className="footer-links">
          <Link to="/find-ride">Find a ride</Link>
          <Link to={offerLink}>Offer a ride</Link>
          <a href="#how-it-works">How it works</a>
        </div>
        <span className="footer-copyright">
          © {new Date().getFullYear()} RideSync
        </span>
      </footer>
    </div>
  );
};

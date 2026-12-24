import { Link } from "@tanstack/react-router"

import { AccessLayout } from "./access-layout"
export function LandingPage() {
  return (
    <AccessLayout landing>
      <nav className="opBetween">
        <div className="opRow">
          <a href="#philosophy">Philosophy</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </div>
        <Link to="/login">Sign in</Link>
      </nav>
      <div className="intro" id="philosophy">
        <h1>Privé salon operations</h1>
        <p>Plan the day’s appointments, manage customer records and track sales across your salons.</p>
        <Link className="member" to="/login">
          Member access
        </Link>
      </div>
      <div className="opGrid" id="services">
        {[
          ["Appointments", "View staff schedules and book client visits."],
          ["Orders and sales", "Track hair orders and sales by appointment or customer."],
          ["Finance", "Review payments, documents and bank transactions."],
        ].map(([title, description]) => (
          <div className="opCard" key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        ))}
      </div>
      <div id="contact">
        <h2>By invitation only</h2>
        <p>Contact your workspace administrator to request access.</p>
        <Link to="/login">Sign in to Privé</Link>
      </div>
    </AccessLayout>
  )
}

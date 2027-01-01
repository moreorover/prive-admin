import { Link } from "@tanstack/react-router"

import { AccessLayout } from "./access-layout"
export function LandingPage() {
  return (
    <AccessLayout landing>
      <div className="entryIntro" id="philosophy">
        <h1>Privé salon operations</h1>
        <p>Plan appointments, manage customer records and track sales across your salons.</p>
        <Link className="member" to="/login">
          Member access
        </Link>
      </div>
      <dl id="services">
        {[
          ["Appointments", "View staff schedules and book client visits."],
          ["Orders and sales", "Track hair orders and sales by appointment or customer."],
          ["Finance", "Review payments, documents and bank transactions."],
        ].map(([title, description]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <div id="contact">
        <h2>By invitation only</h2>
        <p>Contact your workspace administrator to request access.</p>
        <nav aria-label="Page sections">
          <a href="#philosophy">Overview</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </AccessLayout>
  )
}

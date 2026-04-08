"use client";

import { useState } from "react";

type View = "home" | "book" | "connect" | "events" | "inbox" | "account";

const nav = ["home", "book", "connect", "events", "inbox", "account"] as const;

const spaces = [
  { name: "North Cyclorama", type: "Studio", rate: "$145", status: "Open 4 PM onward" },
  { name: "Studio A Podcast Suite", type: "Podcast", rate: "$85", status: "Open 1 PM to 5 PM" },
  { name: "Main Floor Takeover", type: "Event", rate: "$250", status: "Book by request" },
];

const members = [
  { name: "Nyla Brooks", role: "Photographer", city: "New York" },
  { name: "Jordan Vale", role: "Editor", city: "Los Angeles" },
  { name: "Imani Shah", role: "Stylist", city: "Brooklyn" },
];

const events = [
  { title: "Creator Mixer: Fashion x Film", date: "Fri, Apr 11", status: "Booking open" },
  { title: "Podcast Growth Workshop", date: "Sat, Apr 12", status: "Waitlist" },
  { title: "Night Shoot Open House", date: "Thu, Apr 17", status: "RSVP" },
];

export default function HomePage() {
  const [activeView, setActiveView] = useState<View>("home");

  function renderMainPhone() {
    if (activeView === "home") {
      return (
        <div className="screen-stack">
          <article className="card hero-card">
            <p className="eyebrow">Today at Create House</p>
            <h3>Morning events, bookings, and member updates.</h3>
            <p>Book the studio, invite a guest, and see what is happening inside the house today.</p>
            <div className="card-actions">
              <button className="primary">Make a booking</button>
              <button className="secondary">Invite a guest</button>
            </div>
          </article>
          <article className="card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">Events</p>
                <h3>What’s on</h3>
              </div>
              <span className="tiny-link">See all</span>
            </div>
            <div className="compact-list">
              {events.slice(0, 2).map((event) => (
                <div key={event.title} className="list-row">
                  <div className="thumb thumb-poster" />
                  <div>
                    <strong>{event.title}</strong>
                    <p>{event.date} · {event.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      );
    }

    if (activeView === "book") {
      return (
        <div className="screen-stack">
          <div className="tab-row">
            <span className="tab active">Tables</span>
            <span className="tab">Events</span>
            <span className="tab">Studios</span>
            <span className="tab">Spaces</span>
          </div>
          {spaces.map((space, index) => (
            <article key={space.name} className="card">
              <div className={`thumb ${index === 0 ? "thumb-pink" : index === 1 ? "thumb-olive" : "thumb-neutral"}`} />
              <div className="card-heading">
                <div>
                  <p className="eyebrow">{space.type}</p>
                  <h3>{space.name}</h3>
                </div>
                <span className="price-pill">{space.rate}</span>
              </div>
              <p>{space.status}</p>
            </article>
          ))}
        </div>
      );
    }

    if (activeView === "connect") {
      return (
        <div className="screen-stack">
          <article className="card feed-card">
            <p className="eyebrow light">Connect</p>
            <h3>Looking for a creative director on set this week.</h3>
            <p>Jake Stevens · London House · 16h</p>
          </article>
          <article className="card">
            <div className="card-heading">
              <div>
                <p className="eyebrow">People & groups</p>
                <h3>Meet new members</h3>
              </div>
            </div>
            <button className="primary primary-soft">Show me</button>
            <div className="mini-grid">
              <div className="mini-panel">
                <div className="thumb thumb-neutral" />
                <strong>Travel Tips</strong>
              </div>
              <div className="mini-panel">
                <div className="thumb thumb-olive" />
                <strong>Let&apos;s Sublets</strong>
              </div>
            </div>
          </article>
        </div>
      );
    }

    if (activeView === "events") {
      return (
        <div className="screen-stack">
          {events.map((event, index) => (
            <article key={event.title} className="card">
              <div className={`thumb ${index === 0 ? "thumb-pink" : index === 1 ? "thumb-neutral" : "thumb-olive"}`} />
              <p className="eyebrow">{event.status}</p>
              <h3>{event.title}</h3>
              <p>{event.date} · Create House</p>
            </article>
          ))}
        </div>
      );
    }

    if (activeView === "inbox") {
      return (
        <div className="screen-stack">
          <article className="card">
            <p className="eyebrow">Inbox</p>
            <div className="message-list">
              {members.map((member) => (
                <div key={member.name} className="message-row">
                  <div className="avatar">{member.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>
                  <div>
                    <strong>{member.name}</strong>
                    <p>{member.role} · Open to new projects</p>
                  </div>
                  <span className="time-stamp">2w</span>
                </div>
              ))}
            </div>
          </article>
        </div>
      );
    }

    return (
      <div className="screen-stack">
        <article className="card account-card">
          <div className="profile-photo" />
          <h3>Avery Stone</h3>
          <p>Creative Director · Brooklyn, NY</p>
          <div className="card-actions centered">
            <button className="primary">View profile</button>
            <button className="secondary">Share profile</button>
          </div>
        </article>
        <article className="card">
          <div className="settings-list">
            <div className="settings-row"><span>Membership</span><strong>Creator</strong></div>
            <div className="settings-row"><span>Bookings</span><strong>2 upcoming</strong></div>
            <div className="settings-row"><span>House Pay</span><strong>Available</strong></div>
            <div className="settings-row"><span>Settings</span><strong>Open</strong></div>
          </div>
        </article>
      </div>
    );
  }

  return (
    <main className="create-house-root">
      <section className="hero">
        <div className="brand-row">
          <div className="grid-mark" />
          <span>CREATE HOUSE</span>
        </div>
        <h1>Luxury but modern. Social but useful. Built for creators.</h1>
        <p className="intro">
          A completely separate product from Stride. Create House is a premium creative-membership app for booking,
          community, events, messaging, and in-house services.
        </p>
      </section>

      <section className="device-stage">
        <div className="phone-shell phone-small">
          <div className="notch" />
          <div className="phone-screen">
            <div className="phone-inner">
              <div className="screen-stack">
                <article className="card hero-card">
                  <p className="eyebrow">Home</p>
                  <h3>Morning events and member bookings.</h3>
                  <p>Read more</p>
                  <div className="card-actions">
                    <button className="primary">Make a booking</button>
                    <button className="secondary">Invite a guest</button>
                  </div>
                </article>
                <article className="card">
                  <p className="eyebrow">Events</p>
                  <div className="thumb thumb-pink" />
                </article>
              </div>
            </div>
            <div className="bottom-nav">
              <span className="active">Home</span>
              <span>Book</span>
              <span>Connect</span>
              <span>Explore</span>
              <span>Account</span>
            </div>
          </div>
        </div>

        <div className="phone-shell phone-main">
          <div className="notch" />
          <div className="phone-screen">
            <div className="phone-header">
              <div>
                <p className="eyebrow">Create House App</p>
                <h2>{activeView[0].toUpperCase() + activeView.slice(1)}</h2>
              </div>
              <button className="badge-button">9</button>
            </div>
            <div className="phone-inner">{renderMainPhone()}</div>
            <div className="bottom-nav bottom-nav-scroll">
              {nav.map((item) => (
                <button
                  key={item}
                  className={activeView === item ? "active" : ""}
                  onClick={() => setActiveView(item)}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="phone-shell phone-small">
          <div className="notch" />
          <div className="phone-screen">
            <div className="phone-inner">
              <div className="screen-stack">
                <article className="card">
                  <div className="thumb thumb-pink" />
                  <p className="eyebrow">Book</p>
                  <h3>Creator Mixer: Fashion x Film</h3>
                  <p>Booking open</p>
                </article>
                <article className="card">
                  <p className="eyebrow">This week</p>
                  <h3>Events and spaces</h3>
                  <p>Panels, workshops, shoots, and member nights.</p>
                </article>
              </div>
            </div>
            <div className="bottom-nav">
              <span>Home</span>
              <span className="active">Book</span>
              <span>Connect</span>
              <span>Explore</span>
              <span>Account</span>
            </div>
          </div>
        </div>
      </section>

      <section className="summary-grid">
        <article>
          <span>Membership tiers</span>
          <strong>Day Pass, Creator, Agency, Premium</strong>
        </article>
        <article>
          <span>Core app layers</span>
          <strong>Booking, connect, events, inbox, account</strong>
        </article>
        <article>
          <span>Design direction</span>
          <strong>Editorial, minimal, private, premium, social</strong>
        </article>
      </section>
    </main>
  );
}

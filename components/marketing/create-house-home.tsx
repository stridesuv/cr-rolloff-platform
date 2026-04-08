"use client";

import Link from "next/link";
import { useState } from "react";

type TabId = "home" | "book" | "connect" | "events" | "inbox" | "account" | "admin";

interface Space {
  id: string;
  type: string;
  name: string;
  memberRate: number;
  guestRate: number;
  availability: string;
  addOns: string[];
}

interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  status: string;
  tone: "olive" | "terracotta" | "neutral";
}

interface MemberItem {
  id: string;
  name: string;
  role: string;
  city: string;
  bio: string;
  skills: string[];
}

interface MessageItem {
  direction: "sent" | "received";
  text: string;
}

interface ConversationItem {
  id: string;
  name: string;
  role: string;
  preview: string;
  unread: boolean;
  messages: MessageItem[];
}

const navItems: Array<{ id: TabId; label: string }> = [
  { id: "home", label: "Home" },
  { id: "book", label: "Book" },
  { id: "connect", label: "Connect" },
  { id: "events", label: "Events" },
  { id: "inbox", label: "Inbox" },
  { id: "account", label: "Account" },
  { id: "admin", label: "Admin" },
];

const spaces: Space[] = [
  {
    id: "podcast",
    type: "Podcast room",
    name: "Studio A Podcast Suite",
    memberRate: 85,
    guestRate: 130,
    availability: "Open 1:00 PM to 5:00 PM",
    addOns: ["Engineer", "Clip editor", "Social teasers"],
  },
  {
    id: "cyc",
    type: "Cyclorama wall",
    name: "North Cyclorama",
    memberRate: 145,
    guestRate: 220,
    availability: "Open 4:00 PM onward",
    addOns: ["Lighting kit", "Photographer", "Set support"],
  },
  {
    id: "event",
    type: "Event space",
    name: "Main Floor Takeover",
    memberRate: 250,
    guestRate: 420,
    availability: "Book by request",
    addOns: ["AV package", "Event producer", "Videographer"],
  },
];

const events: EventItem[] = [
  {
    id: "mixer",
    title: "Creator Mixer: Fashion x Film",
    date: "Fri, Apr 11 · 7:30 PM",
    location: "Main Floor Lounge",
    status: "Booking open",
    tone: "terracotta",
  },
  {
    id: "podcast-workshop",
    title: "Podcast Growth Workshop",
    date: "Sat, Apr 12 · 1:00 PM",
    location: "Studio A",
    status: "Waitlist",
    tone: "olive",
  },
  {
    id: "night-shoot",
    title: "Night Shoot Open House",
    date: "Thu, Apr 17 · 8:00 PM",
    location: "Production Floor",
    status: "RSVP",
    tone: "neutral",
  },
];

const members: MemberItem[] = [
  {
    id: "nyla",
    name: "Nyla Brooks",
    role: "Photographer",
    city: "New York",
    bio: "Editorial photographer looking for recurring brand, fashion, and beauty work.",
    skills: ["Photographer", "Art Direction", "Beauty"],
  },
  {
    id: "jordan",
    name: "Jordan Vale",
    role: "Editor",
    city: "Los Angeles",
    bio: "Cuts trailers, branded documentaries, social campaigns, and podcast clips.",
    skills: ["Editor", "Color", "Motion"],
  },
  {
    id: "imani",
    name: "Imani Shah",
    role: "Stylist",
    city: "Brooklyn",
    bio: "Fashion stylist for music, launch campaigns, and founder-led brands.",
    skills: ["Stylist", "Fashion", "Brand"],
  },
];

const conversations: ConversationItem[] = [
  {
    id: "jordan",
    name: "Jordan Vale",
    role: "Editor",
    preview: "I can jump on the teaser cut this weekend if you want.",
    unread: true,
    messages: [
      { direction: "received", text: "I can jump on the teaser cut this weekend if you want." },
      { direction: "sent", text: "That would be huge. Can you help with vertical social versions too?" },
      { direction: "received", text: "Yes, send the selects and I’ll map out a quick cut plan tonight." },
    ],
  },
  {
    id: "nyla",
    name: "Nyla Brooks",
    role: "Photographer",
    preview: "Open to shooting the launch if you still need coverage.",
    unread: false,
    messages: [
      { direction: "received", text: "Open to shooting the launch if you still need coverage." },
      { direction: "sent", text: "Yes, I’ll send the moodboard over tonight." },
    ],
  },
];

const feedPosts = [
  {
    title: "Looking for a videographer for a branded launch next Thursday.",
    meta: "Avery Stone · Creative Director · 47m",
    tags: ["#brandshoot", "#videographer", "#paid"],
    tone: "olive",
  },
  {
    title: "Anyone in town for the Creator Mixer this week? Building a small team for a fashion short.",
    meta: "Nyla Brooks · Photographer · 2h",
    tags: ["#collab", "#fashion", "#shortfilm"],
    tone: "terracotta",
  },
];

const notifications = [
  "Production Floor booking starts in 90 minutes.",
  "Jordan Vale replied to your message.",
  "Creator Mixer tickets are 80% claimed.",
  "Membership renewal is due in 12 days.",
];

export function CreateHouseHome() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>("cyc");
  const [selectedEventId, setSelectedEventId] = useState<string>("mixer");
  const [selectedMemberId, setSelectedMemberId] = useState<string>("nyla");
  const [selectedConversationId, setSelectedConversationId] = useState<string>("jordan");
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>(["Lighting kit"]);
  const [notificationMode, setNotificationMode] = useState(false);

  const selectedSpace = spaces.find((space) => space.id === selectedSpaceId) ?? spaces[0];
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events[0];
  const selectedMember = members.find((member) => member.id === selectedMemberId) ?? members[0];
  const selectedConversation = conversations.find((item) => item.id === selectedConversationId) ?? conversations[0];

  function toggleAddOn(addOn: string) {
    setSelectedAddOns((current) =>
      current.includes(addOn) ? current.filter((item) => item !== addOn) : [...current, addOn],
    );
  }

  function renderPhoneContent() {
    if (activeTab === "home") {
      return (
        <div className="create-house-screen-stack">
          <article className="create-house-card create-house-card-highlight">
            <p className="create-house-eyebrow">Today at Create House</p>
            <h4>Production Floor shoot later today</h4>
            <p>2:00 PM to 4:00 PM · North Cyclorama · lighting kit + photographer attached.</p>
            <div className="create-house-card-actions">
              <button type="button" className="button" onClick={() => setActiveTab("book")}>
                Book studio
              </button>
              <button type="button" className="button-secondary" onClick={() => setActiveTab("events")}>
                RSVP to event
              </button>
            </div>
          </article>

          <div className="create-house-duo-grid">
            <article className="create-house-card">
              <p className="create-house-eyebrow">Upcoming</p>
              <h4>Creator Mixer: Fashion x Film</h4>
              <p>Fri, Apr 11 · Main Floor Lounge</p>
            </article>
            <article className="create-house-card create-house-card-deep">
              <p className="create-house-eyebrow">Profile completion</p>
              <h4>84%</h4>
              <p>Finish your portfolio and tags to improve discovery.</p>
            </article>
          </div>

          <article className="create-house-card">
            <div className="create-house-section-row">
              <div>
                <p className="create-house-eyebrow">Suggested creative</p>
                <h4>{selectedMember.name}</h4>
              </div>
              <button type="button" className="button-ghost" onClick={() => setActiveTab("connect")}>
                View
              </button>
            </div>
            <p>{selectedMember.role} · {selectedMember.city}</p>
            <div className="create-house-chip-row">
              {selectedMember.skills.map((skill) => (
                <span key={skill} className="create-house-chip">
                  {skill}
                </span>
              ))}
            </div>
          </article>
        </div>
      );
    }

    if (activeTab === "book") {
      return (
        <div className="create-house-screen-stack">
          <div className="create-house-filter-row">
            <span className="create-house-filter create-house-filter-active">All spaces</span>
            <span className="create-house-filter">Studios</span>
            <span className="create-house-filter">Podcast</span>
            <span className="create-house-filter">Events</span>
          </div>
          {spaces.map((space) => (
            <article key={space.id} className="create-house-card">
              <div className={`create-house-thumbnail create-house-tone-${space.id === "podcast" ? "olive" : space.id === "event" ? "terracotta" : "neutral"}`} />
              <div className="create-house-section-row">
                <div>
                  <p className="create-house-eyebrow">{space.type}</p>
                  <h4>{space.name}</h4>
                </div>
                <button type="button" className="button-ghost" onClick={() => setSelectedSpaceId(space.id)}>
                  Select
                </button>
              </div>
              <p>{space.availability}</p>
              <div className="create-house-chip-row">
                <span className="create-house-chip create-house-chip-active">${space.memberRate}/member</span>
                <span className="create-house-chip">${space.guestRate}/guest</span>
              </div>
            </article>
          ))}

          <article className="create-house-card create-house-booking-sheet">
            <p className="create-house-eyebrow">Booking composer</p>
            <h4>{selectedSpace.name}</h4>
            <p>{selectedSpace.availability}</p>
            <div className="create-house-chip-row">
              {selectedSpace.addOns.map((addOn) => (
                <button
                  key={addOn}
                  type="button"
                  className={`create-house-chip ${selectedAddOns.includes(addOn) ? "create-house-chip-active" : ""}`}
                  onClick={() => toggleAddOn(addOn)}
                >
                  {addOn}
                </button>
              ))}
            </div>
            <div className="create-house-card-actions">
              <button type="button" className="button" onClick={() => setActiveTab("account")}>
                Confirm booking
              </button>
              <button type="button" className="button-secondary" onClick={() => setNotificationMode(true)}>
                Send alert
              </button>
            </div>
          </article>
        </div>
      );
    }

    if (activeTab === "connect") {
      return (
        <div className="create-house-screen-stack">
          {feedPosts.map((post) => (
            <article
              key={post.title}
              className={`create-house-card create-house-feed-card ${
                post.tone === "olive" ? "create-house-feed-olive" : "create-house-feed-terracotta"
              }`}
            >
              <p className="create-house-eyebrow">Members-only post</p>
              <h4>{post.title}</h4>
              <p>{post.meta}</p>
              <div className="create-house-chip-row">
                {post.tags.map((tag) => (
                  <span key={tag} className="create-house-chip create-house-chip-invert">
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}

          <article className="create-house-card">
            <div className="create-house-section-row">
              <div>
                <p className="create-house-eyebrow">Member discovery</p>
                <h4>Suggested creatives</h4>
              </div>
            </div>
            <div className="create-house-member-stack">
              {members.map((member) => (
                <div key={member.id} className="create-house-member-row">
                  <div className="create-house-avatar">{member.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</div>
                  <div>
                    <strong>{member.name}</strong>
                    <p>{member.role} · {member.city}</p>
                  </div>
                  <button
                    type="button"
                    className="button-ghost"
                    onClick={() => {
                      setSelectedMemberId(member.id);
                      setActiveTab("inbox");
                    }}
                  >
                    Connect
                  </button>
                </div>
              ))}
            </div>
          </article>
        </div>
      );
    }

    if (activeTab === "events") {
      return (
        <div className="create-house-screen-stack">
          {events.map((event) => (
            <article key={event.id} className="create-house-card">
              <div className={`create-house-thumbnail create-house-tone-${event.tone}`} />
              <div className="create-house-section-row">
                <div>
                  <p className="create-house-eyebrow">{event.status}</p>
                  <h4>{event.title}</h4>
                </div>
                <button type="button" className="button-ghost" onClick={() => setSelectedEventId(event.id)}>
                  View
                </button>
              </div>
              <p>{event.date}</p>
              <p>{event.location}</p>
              <div className="create-house-card-actions">
                <button type="button" className="button" onClick={() => setNotificationMode(true)}>
                  RSVP
                </button>
                <button type="button" className="button-secondary" onClick={() => setActiveTab("inbox")}>
                  Invite
                </button>
              </div>
            </article>
          ))}
        </div>
      );
    }

    if (activeTab === "inbox") {
      return (
        <div className="create-house-screen-stack">
          <article className="create-house-card">
            <p className="create-house-eyebrow">Ice-breaker prompts</p>
            <div className="create-house-chip-row">
              <span className="create-house-chip">Portfolio compliment</span>
              <span className="create-house-chip">Event intro</span>
              <span className="create-house-chip">Hire for booking</span>
            </div>
          </article>
          {conversations.map((conversation) => (
            <article
              key={conversation.id}
              className={`create-house-card ${conversation.id === selectedConversationId ? "create-house-card-selected" : ""}`}
            >
              <div className="create-house-section-row">
                <div>
                  <h4>{conversation.name}</h4>
                  <p>{conversation.role}</p>
                </div>
                <button type="button" className="button-ghost" onClick={() => setSelectedConversationId(conversation.id)}>
                  {conversation.unread ? "Unread" : "Open"}
                </button>
              </div>
              <p>{conversation.preview}</p>
            </article>
          ))}
          <article className="create-house-card">
            <p className="create-house-eyebrow">Open thread</p>
            <h4>{selectedConversation.name}</h4>
            <div className="create-house-message-thread">
              {selectedConversation.messages.map((message, index) => (
                <div
                  key={`${message.text}-${index}`}
                  className={`create-house-message ${message.direction === "sent" ? "create-house-message-sent" : ""}`}
                >
                  {message.text}
                </div>
              ))}
            </div>
          </article>
        </div>
      );
    }

    if (activeTab === "account") {
      return (
        <div className="create-house-screen-stack">
          <article className="create-house-card create-house-card-deep">
            <p className="create-house-eyebrow">Digital membership card</p>
            <h4>Avery Stone</h4>
            <p>Creator Membership · CH-10284</p>
            <div className="create-house-stats-grid">
              <div><span>Credits</span><strong>420</strong></div>
              <div><span>Profile</span><strong>84%</strong></div>
              <div><span>Check-in</span><strong>QR ready</strong></div>
            </div>
            <div className="create-house-card-actions">
              <button type="button" className="button" onClick={() => setNotificationMode(true)}>
                Wallet later
              </button>
              <button type="button" className="button-secondary">
                Check in
              </button>
            </div>
          </article>

          <article className="create-house-card">
            <p className="create-house-eyebrow">Bookings and billing</p>
            <div className="create-house-booking-row">
              <span>North Cyclorama</span>
              <strong>Apr 8 · Confirmed</strong>
            </div>
            <div className="create-house-booking-row">
              <span>Studio A Podcast Suite</span>
              <strong>Apr 10 · Pending deposit</strong>
            </div>
            <div className="create-house-booking-row">
              <span>Membership billing</span>
              <strong>Stripe recurring active</strong>
            </div>
          </article>
        </div>
      );
    }

    return (
      <div className="create-house-screen-stack">
        <div className="create-house-duo-grid">
          <article className="create-house-card">
            <p className="create-house-eyebrow">Occupancy</p>
            <h4>78%</h4>
            <p>Production Floor and podcast suites are leading this week.</p>
          </article>
          <article className="create-house-card">
            <p className="create-house-eyebrow">Projected revenue</p>
            <h4>$12.4k</h4>
            <p>Memberships, bookings, services, and event tickets are all active.</p>
          </article>
        </div>
        <article className="create-house-card">
          <p className="create-house-eyebrow">Approvals</p>
          <div className="create-house-admin-row">
            <span>Talia Reed · Agency Membership</span>
            <strong>Pending review</strong>
          </div>
          <div className="create-house-admin-row">
            <span>Marco Liu · Creator Membership</span>
            <strong>Interview requested</strong>
          </div>
          <div className="create-house-card-actions">
            <button type="button" className="button">Approve</button>
            <button type="button" className="button-secondary">Hold</button>
          </div>
        </article>
      </div>
    );
  }

  function renderMiniPreview(tab: TabId) {
    if (tab === "connect") {
      return (
        <div className="create-house-screen-stack create-house-screen-stack-compact">
          <article className="create-house-card create-house-feed-card create-house-feed-olive">
            <p className="create-house-eyebrow">Connect</p>
            <h4>Looking for a photographer for a fashion short next week.</h4>
            <p>Avery Stone · New York · 47m</p>
          </article>
          <article className="create-house-card">
            <p className="create-house-eyebrow">People & groups</p>
            <h4>Meet new members</h4>
            <p>Get personalized recommendations based on role, interests, and current projects.</p>
            <button type="button" className="button">
              Show me
            </button>
          </article>
        </div>
      );
    }

    if (tab === "events") {
      return (
        <div className="create-house-screen-stack create-house-screen-stack-compact">
          <article className="create-house-card">
            <div className="create-house-thumbnail create-house-tone-terracotta" />
            <p className="create-house-eyebrow">Booking open</p>
            <h4>Creator Mixer: Fashion x Film</h4>
            <p>Fri, Apr 11 · Main Floor Lounge</p>
          </article>
          <article className="create-house-card">
            <p className="create-house-eyebrow">This week</p>
            <h4>Workshop and event lineup</h4>
            <p>Panels, mixers, screenings, and hands-on sessions built for the member community.</p>
          </article>
        </div>
      );
    }

    return (
      <div className="create-house-screen-stack create-house-screen-stack-compact">
        <article className="create-house-card create-house-card-highlight">
          <p className="create-house-eyebrow">Welcome back</p>
          <h4>Morning events and member bookings</h4>
          <p>Book a room, invite a guest, and see what is happening today in the house.</p>
        </article>
      </div>
    );
  }

  return (
    <main className="page-shell website-shell create-house-shell">
      <section className="create-house-showcase">
        <div className="create-house-showcase-copy">
          <div className="eyebrow">Exclusive creative membership app</div>
          <h1>Create House</h1>
          <p className="create-house-showcase-subhead">
            Book spaces, discover events, connect with creatives, hire in-house talent, and manage the full member experience in one premium app.
          </p>
          <div className="actions create-house-showcase-actions">
            <Link href="#app-preview" className="button">
              See app preview
            </Link>
            <Link href="#architecture" className="button-secondary">
              See product plan
            </Link>
          </div>
        </div>

        <div id="app-preview" className="create-house-phone-gallery">
          <div className="create-house-phone-frame create-house-phone-frame-side">
            <div className="create-house-phone">
              <div className="create-house-notch" />
              <div className="create-house-phone-screen">
                <header className="create-house-phone-header create-house-phone-header-compact">
                  <div>
                    <p className="create-house-eyebrow">Connect</p>
                    <h3>Member feed</h3>
                  </div>
                </header>
                <div className="create-house-phone-content">{renderMiniPreview("connect")}</div>
              </div>
            </div>
          </div>

          <div className="create-house-phone-frame create-house-phone-frame-center">
            <div className="create-house-phone">
              <div className="create-house-notch" />
              <div className="create-house-phone-screen">
                <header className="create-house-phone-header">
                  <div>
                    <p className="create-house-eyebrow">Create House app</p>
                    <h3>{navItems.find((item) => item.id === activeTab)?.label}</h3>
                  </div>
                  <button
                    type="button"
                    className="create-house-alert-badge"
                    onClick={() => setNotificationMode((current) => !current)}
                  >
                    {notifications.length}
                  </button>
                </header>

                <div className="create-house-phone-content">{renderPhoneContent()}</div>

                <nav className="create-house-bottom-nav">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`create-house-nav-button ${activeTab === item.id ? "is-active" : ""}`}
                      onClick={() => setActiveTab(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          </div>

          <div className="create-house-phone-frame create-house-phone-frame-side">
            <div className="create-house-phone">
              <div className="create-house-notch" />
              <div className="create-house-phone-screen">
                <header className="create-house-phone-header create-house-phone-header-compact">
                  <div>
                    <p className="create-house-eyebrow">Book</p>
                    <h3>Events</h3>
                  </div>
                </header>
                <div className="create-house-phone-content">{renderMiniPreview("events")}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="create-house-showcase-notes">
          <article>
            <span>Membership tiers</span>
            <strong>Day Pass, Creator, Agency, Premium</strong>
          </article>
          <article>
            <span>Core app layers</span>
            <strong>Booking, events, connect, inbox, account, admin</strong>
          </article>
          <article>
            <span>Design mood</span>
            <strong>Clean, editorial, minimal, private, modern</strong>
          </article>
        </div>
      </section>

      <section className="create-house-app-preview">
        <div className="create-house-preview-meta panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Product direction</div>
              <h2>Luxury membership utility with social discovery built in.</h2>
            </div>
            <button type="button" className="button-ghost" onClick={() => setNotificationMode((current) => !current)}>
              {notificationMode ? "Hide notifications" : "Open notifications"}
            </button>
          </div>
          <div className="create-house-preview-grid">
            <article>
              <span>Member profile</span>
              <strong>Avery Stone · Creative Director</strong>
            </article>
            <article>
              <span>Membership tier</span>
              <strong>Creator Membership</strong>
            </article>
            <article>
              <span>Unread messages</span>
              <strong>{conversations.filter((conversation) => conversation.unread).length}</strong>
            </article>
          </div>
        </div>

        <div className="grid-two create-house-summary-grid">
          <article className="panel create-house-context-card">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Selected details</div>
                <h2>{notificationMode ? "Notification center" : "Current product state"}</h2>
              </div>
            </div>
            {notificationMode ? (
              <div className="simple-list">
                {notifications.map((item) => (
                  <div key={item} className="website-benefit-row">
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="section-stack">
                <div className="website-benefit-row">
                  <strong>Selected space</strong>
                  <span>{selectedSpace.name} · {selectedSpace.availability}</span>
                </div>
                <div className="website-benefit-row">
                  <strong>Selected event</strong>
                  <span>{selectedEvent.title} · {selectedEvent.date}</span>
                </div>
                <div className="website-benefit-row">
                  <strong>Selected creative</strong>
                  <span>{selectedMember.name} · {selectedMember.role}</span>
                </div>
                <div className="website-benefit-row">
                  <strong>Open conversation</strong>
                  <span>{selectedConversation.name} · {selectedConversation.preview}</span>
                </div>
              </div>
            )}
          </article>

          <article className="panel create-house-context-card">
            <div className="section-heading">
              <div>
                <div className="eyebrow">MVP priorities</div>
                <h2>What gets built first</h2>
              </div>
            </div>
            <div className="simple-list">
              <div className="website-benefit-row">
                <strong>1. Auth and memberships</strong>
                <span>Approval flow, tiers, billing, onboarding, digital member card.</span>
              </div>
              <div className="website-benefit-row">
                <strong>2. Booking system</strong>
                <span>Studios, resources, add-ons, rates, cancellations, and reschedules.</span>
              </div>
              <div className="website-benefit-row">
                <strong>3. Events and RSVP</strong>
                <span>Discovery, attendance, reminders, waitlists, and admin publishing.</span>
              </div>
              <div className="website-benefit-row">
                <strong>4. Discovery and DMs</strong>
                <span>Profiles, search, connection requests, and direct messaging.</span>
              </div>
              <div className="website-benefit-row">
                <strong>5. Admin and payments</strong>
                <span>Operations, provider assignments, Stripe checkout, and reporting.</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="website-section create-house-section" id="connect">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Feature map</div>
            <h2>One product, multiple tightly connected layers.</h2>
          </div>
          <p className="section-copy">
            The app supports real-world operations, creative networking, and monetization without feeling cluttered.
          </p>
        </div>
        <div className="grid-three create-house-feature-grid">
          <article className="panel">
            <div className="eyebrow">Membership</div>
            <h3>Apply, join, manage billing, and carry a digital card.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Booking</div>
            <h3>Reserve podcast rooms, cyc walls, suites, meetings, and event space.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Community</div>
            <h3>Discover members, connect naturally, post collaborations, and message directly.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Events</div>
            <h3>Drive attendance with RSVP, waitlists, reminders, and social proof.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Marketplace</div>
            <h3>Hire editors, photographers, videographers, engineers, and other in-house talent.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Admin</div>
            <h3>Approve applications, manage inventory, moderate feed, and monitor analytics.</h3>
          </article>
        </div>
      </section>

      <section className="website-section create-house-section" id="architecture">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Product architecture</div>
            <h2>Recommended stack, schema, and route planning.</h2>
          </div>
          <Link href="#architecture" className="button-secondary">
            Architecture summary
          </Link>
        </div>
        <div className="grid-two">
          <article className="panel">
            <div className="eyebrow">Recommended stack</div>
            <h3>Next.js, TypeScript, PostgreSQL, Prisma, Stripe, realtime messaging, mobile-ready monorepo.</h3>
          </article>
          <article className="panel">
            <div className="eyebrow">Delivery model</div>
            <h3>MVP first on responsive web, with shared contracts so the product can expand into native later.</h3>
          </article>
        </div>
      </section>
    </main>
  );
}

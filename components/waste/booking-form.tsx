"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BellRing,
  CalendarDays,
  Camera,
  Check,
  CircleDollarSign,
  Clock3,
  MapPinned,
  ShieldCheck,
  Trash2,
  Truck,
  UserRound,
} from "lucide-react";
import { SizeComparisonGrid } from "@/components/waste/platform-ui";
import { estimateQuote, formatCurrency, getAvailabilitySnapshot, TenantRecord } from "@/lib/waste-platform";

const propertyTypes = ["Residential", "Commercial", "Job site", "HOA / shared"];
const serviceSpeeds = ["Next route", "Priority", "Same day"];
const placementOptions = ["Driveway", "Street permit", "Job site lot", "Rear alley"];
const accessOptions = ["Text me updates", "Need driveway boards", "Gate / code access", "Call before arrival"];

function offsetDate(days: number) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
}

function addDaysToDate(value: string, days: number) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

type SubmissionState = {
  bookingId: string;
  orderNumber: string;
  customerId: string;
  invoiceNumber: string;
};

export function BookingForm({ tenant, initialSizeId }: { tenant: TenantRecord; initialSizeId?: string }) {
  const defaultSizeId =
    tenant.dumpsterSizes.find((size) => size.id === initialSizeId)?.id ??
    tenant.dumpsterSizes.find((size) => size.popular)?.id ??
    tenant.dumpsterSizes[0].id;
  const defaultSize = tenant.dumpsterSizes.find((size) => size.id === defaultSizeId) ?? tenant.dumpsterSizes[0];
  const defaultDropoffDate = offsetDate(2);
  const defaultPickupDate = addDaysToDate(defaultDropoffDate, defaultSize.includedDays);
  const [sizeId, setSizeId] = useState(defaultSizeId);
  const [serviceAreaId, setServiceAreaId] = useState(tenant.serviceAreas[0].id);
  const [dropoffDate, setDropoffDate] = useState(defaultDropoffDate);
  const [pickupDate, setPickupDate] = useState(defaultPickupDate);
  const [materialType, setMaterialType] = useState(defaultSize.acceptedMaterials[0]);
  const [propertyType, setPropertyType] = useState(propertyTypes[0]);
  const [serviceSpeed, setServiceSpeed] = useState(serviceSpeeds[0]);
  const [placement, setPlacement] = useState(placementOptions[0]);
  const [accessSelections, setAccessSelections] = useState<string[]>(["Text me updates", "Call before arrival"]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [permitNote, setPermitNote] = useState("");
  const [notes, setNotes] = useState("");
  const [sitePhoto, setSitePhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<SubmissionState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const size = tenant.dumpsterSizes.find((item) => item.id === sizeId) ?? tenant.dumpsterSizes[0];
  const area = tenant.serviceAreas.find((item) => item.id === serviceAreaId) ?? tenant.serviceAreas[0];
  const quote = estimateQuote(tenant, sizeId, serviceAreaId, dropoffDate, pickupDate, serviceSpeed);
  const availability = getAvailabilitySnapshot(tenant, sizeId, dropoffDate, pickupDate);

  useEffect(() => {
    if (initialSizeId && tenant.dumpsterSizes.some((item) => item.id === initialSizeId) && initialSizeId !== sizeId) {
      setSizeId(initialSizeId);
    }
  }, [initialSizeId, sizeId, tenant.dumpsterSizes]);

  useEffect(() => {
    if (!size.acceptedMaterials.includes(materialType)) {
      setMaterialType(size.acceptedMaterials[0]);
    }
  }, [materialType, size]);

  useEffect(() => {
    if (pickupDate < dropoffDate) {
      setPickupDate(dropoffDate);
    }
  }, [dropoffDate, pickupDate]);

  function toggleAccess(option: string) {
    setAccessSelections((current) =>
      current.includes(option) ? current.filter((item) => item !== option) : [...current, option],
    );
  }

  function validateClientForm() {
    if (fullName.trim().length < 2) {
      return "Enter the customer name.";
    }

    if (phone.trim().length < 7) {
      return "Enter a valid phone number.";
    }

    if (!email.includes("@")) {
      return "Enter a valid email address.";
    }

    if (serviceAddress.trim().length < 6) {
      return "Enter the service address.";
    }

    if (dropoffDate < todayIso()) {
      return "Drop-off date must be today or later.";
    }

    if (pickupDate < dropoffDate) {
      return "Pickup date must be on or after the drop-off date.";
    }

    return null;
  }

  async function submitBooking(requestMode: "BOOKING" | "QUOTE") {
    if (isSubmitting) {
      return;
    }

    setError(null);
    setSubmission(null);

    const validationError = validateClientForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("tenantSlug", tenant.slug);
      formData.set("requestMode", requestMode);
      formData.set("fullName", fullName);
      formData.set("phone", phone);
      formData.set("email", email);
      formData.set("serviceAreaId", serviceAreaId);
      formData.set("sizeId", sizeId);
      formData.set("dropoffDate", dropoffDate);
      formData.set("pickupDate", pickupDate);
      formData.set("serviceAddress", serviceAddress);
      formData.set("materialType", materialType);
      formData.set("propertyType", propertyType);
      formData.set("serviceSpeed", serviceSpeed);
      formData.set("placement", placement);
      formData.set("permitNote", permitNote);
      formData.set("notes", notes);
      accessSelections.forEach((item) => formData.append("accessSelections", item));

      if (sitePhoto) {
        formData.set("sitePhoto", sitePhoto);
      }

      const response = await fetch("/api/waste/bookings", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        error?: string;
        booking?: { id: string; orderNumber: string };
        customer?: { id: string };
        invoice?: { invoiceNumber: string };
      };

      if (!response.ok || !payload.booking || !payload.customer || !payload.invoice) {
        throw new Error(payload.error ?? "Unable to submit booking request.");
      }

      setSubmission({
        bookingId: payload.booking.id,
        orderNumber: payload.booking.orderNumber,
        customerId: payload.customer.id,
        invoiceNumber: payload.invoice.invoiceNumber,
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit booking request.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="booking-grid">
        <div className="card section-card booking-card">
          <div className="section-header">
            <div>
              <div className="eyebrow">Book online</div>
              <h2>Container booking that feels fast on mobile and clear for dispatch.</h2>
            </div>
          </div>

          <div className="booking-section">
            <div className="mini-eyebrow">1. Contact</div>
            <div className="form-grid">
              <label className="field">
                <span>Full name</span>
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" required />
              </label>
              <label className="field">
                <span>Phone number</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Best number for route updates" required />
              </label>
              <label className="field field-span-2">
                <span>Email address</span>
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Invoice and booking confirmation email"
                  required
                />
              </label>
            </div>
          </div>

          <div className="booking-section">
            <div className="mini-eyebrow">2. Service setup</div>
            <div className="form-grid">
              <label className="field">
                <span>Dumpster size</span>
                <select value={sizeId} onChange={(event) => setSizeId(event.target.value)}>
                  {tenant.dumpsterSizes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label} • {item.cubicYards} yd
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Service area</span>
                <select value={serviceAreaId} onChange={(event) => setServiceAreaId(event.target.value)}>
                  {tenant.serviceAreas.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="chip-group">
              {propertyTypes.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip-button ${propertyType === item ? "active" : ""}`}
                  aria-pressed={propertyType === item}
                  onClick={() => setPropertyType(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="chip-group">
              {serviceSpeeds.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip-button ${serviceSpeed === item ? "active" : ""}`}
                  aria-pressed={serviceSpeed === item}
                  onClick={() => setServiceSpeed(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="booking-section">
            <div className="mini-eyebrow">3. Schedule and location</div>
            <div className="form-grid">
              <label className="field">
                <span>Drop-off date</span>
                <input
                  type="date"
                  value={dropoffDate}
                  min={todayIso()}
                  onChange={(event) => setDropoffDate(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Pickup date</span>
                <input
                  type="date"
                  value={pickupDate}
                  min={dropoffDate}
                  onChange={(event) => setPickupDate(event.target.value)}
                  required
                />
              </label>
              <label className="field field-span-2">
                <span>Service address</span>
                <input value={serviceAddress} onChange={(event) => setServiceAddress(event.target.value)} placeholder="Street address" required />
              </label>
              <label className="field">
                <span>Waste / material type</span>
                <select value={materialType} onChange={(event) => setMaterialType(event.target.value as typeof materialType)}>
                  {size.acceptedMaterials.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Placement preference</span>
                <select value={placement} onChange={(event) => setPlacement(event.target.value)}>
                  {placementOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="booking-section">
            <div className="mini-eyebrow">4. Site readiness</div>
            <div className="chip-group">
              {accessOptions.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip-button ${accessSelections.includes(item) ? "active" : ""}`}
                  aria-pressed={accessSelections.includes(item)}
                  onClick={() => toggleAccess(item)}
                >
                  {accessSelections.includes(item) ? <Check size={14} /> : null}
                  {item}
                </button>
              ))}
            </div>

            <div className="form-grid">
              <label className="field">
                <span>Site photo upload</span>
                <input type="file" accept="image/*" onChange={(event) => setSitePhoto(event.target.files?.[0] ?? null)} />
                <small>JPG, PNG, or WebP up to 4MB. Visible later in dispatch and portal history.</small>
              </label>
              <label className="field">
                <span>Permit / HOA note</span>
                <input
                  value={permitNote}
                  onChange={(event) => setPermitNote(event.target.value)}
                  placeholder="Optional permit number or HOA restrictions"
                />
              </label>
              <label className="field field-span-2">
                <span>Job notes</span>
                <textarea
                  rows={5}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Gate codes, placement notes, low wires, job contact, or access details."
                />
              </label>
            </div>
          </div>

          <div className="hero-actions">
            <button
              className="button-primary"
              type="button"
              onClick={() => submitBooking("BOOKING")}
              disabled={isSubmitting || !availability.isAvailable}
            >
              {isSubmitting ? "Submitting..." : "Submit booking request"}
            </button>
            <button className="button-secondary" type="button" onClick={() => submitBooking("QUOTE")} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save as quote request"}
            </button>
          </div>

          {error ? <div className="inline-error">{error}</div> : null}

          {submission ? (
            <div className="inline-success">
              <strong>{submission.orderNumber} is now in the system.</strong>
              <span>
                Booking and invoice records were created successfully. Use the customer email and order number to open
                the portal, or hand the order to office staff right away.
              </span>
              <div className="hero-actions success-actions">
                <Link
                  href={`/portal-access?email=${encodeURIComponent(email)}&order=${encodeURIComponent(submission.orderNumber)}`}
                  className="button-secondary"
                >
                  Open customer portal
                </Link>
                <Link href="/ops/login" className="button-ghost">
                  Open internal ops
                </Link>
              </div>
            </div>
          ) : null}
        </div>

        <div className="quote-column">
          <div className="card quote-card quote-card-hero">
            <div className="eyebrow">Instant quote</div>
            <div className="quote-total-block">
              <span className="quote-total-label">Estimated total</span>
              <h3>{formatCurrency(quote.total)}</h3>
            </div>
            <p className="quote-intro">
              {size.label} for {propertyType.toLowerCase()} service in {area.name}, with {serviceSpeed.toLowerCase()} handling
              and delivery notes ready for dispatch.
            </p>
            <div className="summary-list compact">
              <div className="summary-row quote-breakdown-row">
                <CircleDollarSign size={16} />
                <span>Base rental</span>
                <strong>{formatCurrency(quote.baseRate)}</strong>
              </div>
              <div className="summary-row quote-breakdown-row">
                <MapPinned size={16} />
                <span>Area surcharge</span>
                <strong>{formatCurrency(quote.areaSurcharge)}</strong>
              </div>
              <div className="summary-row quote-breakdown-row">
                <Truck size={16} />
                <span>Service speed premium</span>
                <strong>{formatCurrency(quote.servicePremium)}</strong>
              </div>
              <div className="summary-row quote-breakdown-row">
                <CalendarDays size={16} />
                <span>Extra-day fee</span>
                <strong>{formatCurrency(quote.extraDayFee)}</strong>
              </div>
              <div className="summary-row quote-breakdown-row">
                <Trash2 size={16} />
                <span>Environmental fee</span>
                <strong>{formatCurrency(quote.environmentalFee)}</strong>
              </div>
            </div>
            <div className="quote-meta-row">
              <span>{size.includedDays} day rental included</span>
              <span>{size.dimensionsFeet}</span>
            </div>
            <div className={`availability-banner ${availability.isAvailable ? "available" : "full"}`}>
              {availability.isAvailable
                ? `${availability.remainingContainers} of ${availability.totalContainers} ${size.label.toLowerCase()} containers open for these dates.`
                : `That date range is full for ${size.label.toLowerCase()} containers. Save a quote or choose another date.`}
            </div>
          </div>

          <div className="card section-card mobile-preview-card">
            <div className="mini-eyebrow">Customer-facing mobile flow</div>
            <div className="mini-phone">
              <div className="mini-phone-bar">C&amp;R booking</div>
              <div className="mini-phone-body">
                <div className="mini-phone-route" />
                <div className="mini-phone-stat">
                  <Truck size={15} />
                  <span>{size.label}</span>
                </div>
                <div className="mini-phone-stat">
                  <Clock3 size={15} />
                  <span>{serviceSpeed}</span>
                </div>
                <div className="mini-phone-stat">
                  <BellRing size={15} />
                  <span>{accessSelections.includes("Text me updates") ? "Text updates on" : "Email only"}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card section-card">
            <div className="section-header">
              <div>
                <div className="eyebrow">Selection summary</div>
                <h2>{size.label}</h2>
              </div>
            </div>
            <div className="detail-grid">
              <div className="detail-row">
                <span>Best for</span>
                <strong>{size.bestFor}</strong>
              </div>
              <div className="detail-row">
                <span>Tonnage included</span>
                <strong>{size.tonAllowanceTons} tons</strong>
              </div>
              <div className="detail-row">
                <span>Placement</span>
                <strong>{placement}</strong>
              </div>
              <div className="detail-row">
                <span>Lead time</span>
                <strong>{area.leadTime}</strong>
              </div>
            </div>
          </div>

          <div className="card utility-card">
            <div className="utility-item">
              <UserRound size={18} />
              <div>
                <strong>Easy for customers</strong>
                <span>Contact info, dates, photos, material type, and placement all happen in one flow.</span>
              </div>
            </div>
            <div className="utility-item">
              <ShieldCheck size={18} />
              <div>
                <strong>Ready for office ops</strong>
                <span>Every field here is selected to help dispatch, billing, and drivers without back-and-forth calls.</span>
              </div>
            </div>
            <div className="utility-item">
              <Camera size={18} />
              <div>
                <strong>Photo-ready intake</strong>
                <span>Site conditions and access proof are already accounted for in the booking experience.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section id="booking-form" className="card section-card comparison-section">
        <div className="section-header">
          <div>
            <div className="eyebrow">Compare sizes</div>
            <h2>See every container size, specs, and best-fit use cases before you choose.</h2>
          </div>
        </div>
        <SizeComparisonGrid tenant={tenant} selectedSizeId={sizeId} onSelectSize={setSizeId} />
      </section>
    </>
  );
}

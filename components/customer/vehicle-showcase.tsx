import Image from "next/image";
import Link from "next/link";
import { vehicles } from "@/lib/data/demo";
import { BrandLogo } from "@/components/shared/brand-logo";

export function VehicleShowcase() {
  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Fleet visuals</div>
          <h2>Choose by vehicle, features, and cabin spec</h2>
        </div>
      </div>
      <div className="showcase-grid">
        {vehicles.map((vehicle) => (
          <article className="showcase-card" key={vehicle.id}>
            {vehicle.imageUrl ? (
              <Link href={`/book?vehicle=${vehicle.id}`} className="showcase-image-wrap">
                <Image src={vehicle.imageUrl} alt={vehicle.label} fill className="showcase-image fleet-vehicle-image" />
              </Link>
            ) : (
              <div className="showcase-image-wrap showcase-image-fallback">
                <BrandLogo href="/" size="sm" />
                <div className="showcase-fallback-copy">
                  <span className="eyebrow">{vehicle.make}</span>
                  <strong>{vehicle.model}</strong>
                  <span className="meta">Real fleet photography can be swapped in per vehicle.</span>
                </div>
              </div>
            )}
            <div className="showcase-copy">
              <div className="split-line">
                <strong>{vehicle.label}</strong>
                <span className="pill">{vehicle.class.replaceAll("_", " ")}</span>
              </div>
              <p className="meta">{vehicle.summary}</p>
              <div className="tag-row">
                {vehicle.features?.map((feature) => (
                  <span className="chip" key={feature}>
                    {feature}
                  </span>
                ))}
              </div>
              <div className="spec-grid">
                {vehicle.specs?.map((spec) => (
                  <div className="spec-card" key={`${vehicle.id}-${spec.label}`}>
                    <span className="meta">{spec.label}</span>
                    <strong>{spec.value}</strong>
                  </div>
                ))}
              </div>
              <div className="actions">
                <Link href={`/book?vehicle=${vehicle.id}`} className="button-secondary">
                  Book this vehicle
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

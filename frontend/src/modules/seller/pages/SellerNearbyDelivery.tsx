import { useCallback, useEffect, useState } from "react";
import {
  getNearbyDeliveryPartners,
  NearbyDeliveryData,
} from "../../../services/api/nearbyDeliveryService";

const REFRESH_MS = 30000;

export default function SellerNearbyDelivery() {
  const [data, setData] = useState<NearbyDeliveryData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await getNearbyDeliveryPartners());
      setError(null);
    } catch (err) {
      console.error("Failed to load nearby delivery partners", err);
      setError("Could not load delivery partners. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const freeCount = data?.partners.filter((p) => !p.isBusy).length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Nearby Delivery Partners</h1>
          {data?.hasShopLocation && (
            <p className="text-sm text-neutral-500">
              {freeCount} free of {data.partners.length} online within {data.radiusKm} km
            </p>
          )}
        </div>
        <button
          onClick={load}
          className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">
          Refresh
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

      {loading ? (
        <p className="text-sm text-neutral-500">Loading...</p>
      ) : data && !data.hasShopLocation ? (
        <div className="p-6 bg-white rounded-xl border border-neutral-200 text-sm text-neutral-600">
          Your shop location is not set. Add it in Account Settings to see nearby delivery partners.
        </div>
      ) : data && data.partners.length === 0 ? (
        <div className="p-6 bg-white rounded-xl border border-neutral-200 text-sm text-neutral-600">
          No delivery partners are online near your shop right now.
        </div>
      ) : (
        data && (
          <ul className="bg-white rounded-xl border border-neutral-200 divide-y divide-neutral-100">
            {data.partners.map((partner) => (
              <li key={partner.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-neutral-900">{partner.firstName}</p>
                  <p className="text-xs text-neutral-500">{partner.distanceKm} km away</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    partner.isBusy ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"
                  }`}>
                  {partner.isBusy ? "Busy" : "Free"}
                </span>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

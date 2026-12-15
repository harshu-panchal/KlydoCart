import { Request, Response } from "express";
import Delivery from "../../../models/Delivery";
import Seller from "../../../models/Seller";
import { asyncHandler } from "../../../utils/asyncHandler";
import { isDeliveryBoyBusy } from "../../../services/orderNotificationService";

// A location older than this is treated as stale (app closed or phone locked)
const LOCATION_FRESH_MS = 3 * 60 * 1000;
const MAX_RESULTS = 50;

/**
 * Online delivery partners within the seller's service radius, nearest first
 * GET /api/v1/seller/nearby-delivery
 */
export const getNearbyDeliveryPartners = asyncHandler(
  async (req: Request, res: Response) => {
    const seller = await Seller.findById(req.user?.userId).select(
      "latitude longitude location serviceRadiusKm"
    );

    if (!seller) {
      return res.status(404).json({ success: false, message: "Seller not found" });
    }

    const coordinates = seller.location?.coordinates;
    const longitude = coordinates?.length === 2 ? coordinates[0] : parseFloat(seller.longitude || "");
    const latitude = coordinates?.length === 2 ? coordinates[1] : parseFloat(seller.latitude || "");
    const radiusKm = seller.serviceRadiusKm || 10;

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(200).json({
        success: true,
        data: { hasShopLocation: false, radiusKm, partners: [] },
      });
    }

    // $geoNear returns results nearest first, with the distance in meters
    const nearby = await Delivery.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [longitude, latitude] },
          key: "location", // the collection also has a location.coordinates index
          distanceField: "distanceMeters",
          maxDistance: radiusKm * 1000,
          spherical: true,
          query: {
            isOnline: true,
            status: "Active",
            locationUpdatedAt: { $gte: new Date(Date.now() - LOCATION_FRESH_MS) },
          },
        },
      },
      { $limit: MAX_RESULTS },
      { $project: { name: 1, distanceMeters: 1 } },
    ]);

    // Only first name, distance and availability leave the server
    const partners = await Promise.all(
      nearby.map(async (partner) => ({
        id: partner._id,
        firstName: String(partner.name || "").trim().split(/\s+/)[0],
        distanceKm: Math.round(partner.distanceMeters / 100) / 10,
        isBusy: await isDeliveryBoyBusy(partner._id),
      }))
    );

    return res.status(200).json({
      success: true,
      data: { hasShopLocation: true, radiusKm, partners },
    });
  }
);

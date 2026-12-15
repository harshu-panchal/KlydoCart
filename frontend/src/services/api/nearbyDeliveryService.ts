import api from "./config";

export interface NearbyDeliveryPartner {
  id: string;
  firstName: string;
  distanceKm: number;
  isBusy: boolean;
}

export interface NearbyDeliveryData {
  hasShopLocation: boolean;
  radiusKm: number;
  partners: NearbyDeliveryPartner[];
}

export const getNearbyDeliveryPartners = async (): Promise<NearbyDeliveryData> => {
  const response = await api.get("/seller/nearby-delivery");
  return response.data.data;
};

import api from '../lib/api';

export enum PickupStatus {
  PENDING = 'PENDING',
  REQUESTED = 'REQUESTED',
  ASSIGNED = 'ASSIGNED',
  IN_TRANSIT = 'IN_TRANSIT',
  COLLECTED_PENDING_VERIFICATION = 'COLLECTED_PENDING_VERIFICATION',
  COMPLETED = 'COMPLETED',
  CANCELED = 'CANCELED',
}

export interface CreatePickupDto {
  post_id: number;
  owner_id: number;
  collector_id?: number;
  status: PickupStatus;
  contact_number?: string;
  access_notes?: string;
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  cancel_reason?: string;
  cancel_notes?: string;
  collected_weight?: number;
}

export interface UpdatePickupDto extends Partial<CreatePickupDto> {}

export interface Pickup {
  id: number;
  post_id: number;
  owner_id: number;
  collector_id?: number;
  status: PickupStatus;
  contact_number?: string;
  access_notes?: string;
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  cancel_reason?: string;
  cancel_notes?: string;
  collected_weight?: number;
  deleted_at?: string | null;
  createdAt: string;
  created_at?: string | null;
  updatedAt: string;
  updated_at?: string | null;
  scheduled_at?: string | null;
  completed_at?: string | null;
  post?: {
    id: number;
    title: string;
    description?: string;
    category?: string;
    quantity?: number;
    address?: string;
    images?: Array<{ url: string }>;
    collector?: {
      id?: number;
      name?: string;
      rating?: number;
      photo?: string;
      vehicle?: string;
    };
    collector_name?: string;
    collector_photo?: string;
  };
}

export const getPickupCreatedAt = (pickup: Pickup): string | null =>
  pickup.created_at ?? pickup.createdAt ?? null;

export const getPickupCreatedAtTimestamp = (pickup: Pickup): number => {
  const createdAt = getPickupCreatedAt(pickup);
  if (!createdAt) return 0;
  const timestamp = Date.parse(createdAt);
  return Number.isNaN(timestamp) ? 0 : timestamp;
};

export const getPickupScheduledAt = (pickup: Pickup): string | null =>
  pickup.scheduled_at ?? pickup.scheduled_date ?? null;

class PickupService {
  /**
   * Fetch all pickups available
   */
  static async getAllPickups(): Promise<Pickup[]> {
    const response = await api.get('/pickup');
    return response.data;
  }

  /**
   * Fetch pickups for the current user
   */
  static async getMyPickups(): Promise<Pickup[]> {
    const response = await api.get('/pickup/myPickups');
    return response.data;
  }

  static async getMyOwnedPickups(): Promise<Pickup[]> {
    const response = await api.get('/pickup/myOwnedPickups');
    return response.data;
  }

  static async getMyPendingPickupsSummary(): Promise<{ post_id: number; count: number }[]> {
    const response = await api.get('/pickup/myPendingSummary');
    return response.data;
  }

  /**
   * Create a new pickup for a post.
   * Backend: POST /pickup
   */
  static async createPickup(data: CreatePickupDto): Promise<Pickup> {
    const response = await api.post('/pickup', data);
    return response.data;
  }

  /**
   * Get pickup by ID
   */
  static async getPickupById(id: number): Promise<Pickup> {
    const response = await api.get(`/pickup/${id}`);
    return response.data;
  }

  /**
   * Update an existing pickup
   * Backend: PATCH /pickup/:id
   */
  static async updatePickup(id: number, data: UpdatePickupDto): Promise<Pickup> {
    const response = await api.patch(`/pickup/${id}`, data);
    return response.data;
  }

  /**
   * Collector makes an offer on an existing pickup.
   * Backend: PATCH /pickup/:id/request-pickup  (:id is a Pickup ID)
   * Notifies the pickup owner. Does not assign a collector or change status.
   */
  static async requestPickup(id: number, quantity?: number): Promise<{ message: string }> {
    const response = await api.patch(`/pickup/${id}/request-pickup`, { quantity });
    return response.data;
  }

  /**
   * Owner assigns a collector to a pickup.
   * Backend: PATCH /pickup/:id/assign-collector  (requires status REQUESTED)
   * Sets collector_id, status ASSIGNED, and deducts weight from the post.
   */
  static async assignCollector(id: number, weight?: number): Promise<Pickup> {
    const response = await api.patch(`/pickup/${id}/assign-collector`, { weight });
    return response.data;
  }

  /**
   * Collector starts transit.
   * Backend: PATCH /pickup/:id/start-transit
   * Transitions to IN_TRANSIT.
   */
  static async startTransit(id: number): Promise<Pickup> {
    const response = await api.patch(`/pickup/${id}/start-transit`);
    return response.data;
  }

  /**
   * Owner validates completion and records collected weight.
   * Backend: PATCH /pickup/:id/validate-completed  (requires status IN_TRANSIT)
   * Transitions to COMPLETED.
   */
  static async validateCompletedPickup(
    id: number,
    collected_weight?: number,
  ): Promise<Pickup> {
    const response = await api.patch(`/pickup/${id}/validate-completed`, {
      collected_weight,
    });
    return response.data;
  }

  /**
   * Cancel pickup (collector or supplier).
   * Backend: PATCH /pickup/:id/cancel
   * Reverts to PENDING, clears collector_id, restores quantity to the post.
   */
  static async cancelPickup(id: number, quantity?: number): Promise<Pickup> {
    const response = await api.patch(`/pickup/${id}/cancel`, { quantity });
    return response.data;
  }
}

export default PickupService;

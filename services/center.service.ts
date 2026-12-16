import { isAxiosError } from 'axios';
import api from '../lib/api';

export enum WasteCategory {
  PLASTIC = 'PLASTIC',
  GLASS = 'GLASS',
  PAPER = 'PAPER',
  METAL = 'METAL',
  ELECTRONIC = 'ELECTRONIC',
  ORGANIC = 'ORGANIC',
  OTHER = 'OTHER'
}

export interface CreateCenterDTO {
  owner_id: number;
  accepted_categories: WasteCategory[];
  opening_hours?: string;
  latitude: number;
  longitude: number;
  address: string;
}

export interface Center {
  id: number;
  owner_id: number;
  accepted_categories: WasteCategory[];
  opening_hours?: string;
  latitude: number;
  longitude: number;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface CenterDashboard {
  name: string | null;
  accepted_categories: number;
  opening_hours: string | null;
  address: string;
  owner_name?: string | null;
  recommended_time?: number | null;
}

export type CenterMaterialCategory =
  | 'PLASTIC'
  | 'GLASS'
  | 'PAPER'
  | 'METAL'
  | 'ORGANIC'
  | 'TEXTILE'
  | 'HAZARDOUS'
  | 'MIXED';

export interface CenterCategoryPrice {
  id: number;
  center_id: number;
  category: CenterMaterialCategory;
  price: number;
  created_at: string;
  update_at: string | null;
  deleted_at: string | null;
}

export interface CreateCenterCategoryPriceDto {
  category: CenterMaterialCategory;
  price: number;
}

export function getCenterServiceErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (
      Array.isArray(message) &&
      message.every((item) => typeof item === 'string')
    ) {
      return message.join(', ');
    }
  }
  return fallback;
}

class CenterService {
  static async getDashboard(): Promise<CenterDashboard> {
    const response = await api.get<CenterDashboard>('/center/dashboard');
    return response.data;
  }

  /**
   * Get center details by ID
   */
  static async getCenter(id: number): Promise<Center> {
    const response = await api.get(`/center/${id}`);
    return response.data;
  }

  /**
   * Create a new center (requires admin auth typically)
   */
  static async createCenter(data: CreateCenterDTO): Promise<Center> {
    const response = await api.post('/center', data);
    return response.data;
  }

  /**
   * Delete a center
   */
  static async deleteCenter(id: number): Promise<void> {
    const response = await api.delete(`/center/${id}`);
    return response.data;
  }

  static async getCategoryPrices(): Promise<CenterCategoryPrice[]> {
    const response = await api.get<CenterCategoryPrice[]>('/center/categories');
    return response.data;
  }

  static async addCategoryPrice(
    data: CreateCenterCategoryPriceDto,
  ): Promise<CenterCategoryPrice> {
    const response = await api.post<CenterCategoryPrice>(
      '/center/categoryPrice',
      data,
    );
    return response.data;
  }

  static async updateCategoryPrice(
    id: number,
    price: number,
  ): Promise<CenterCategoryPrice> {
    const response = await api.patch<CenterCategoryPrice>(
      `/center/category/${id}`,
      { price },
    );
    return response.data;
  }

  static async deleteCategoryPrice(id: number): Promise<void> {
    await api.delete(`/center/category/${id}`);
  }
}

export default CenterService;

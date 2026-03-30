/**
 * Google Sheets Service
 * This service uses a Google Apps Script Web App as a proxy to read/write to a Google Sheet.
 */

import { config } from '../config';
import { Store, Dish, Plan, Order, OrderItem } from '../types';

export interface GoogleSheetsData {
  stores: Store[];
  dishes: Dish[];
  plans: Plan[];
  orders: Order[];
}

class GoogleSheetsService {
  private webAppUrl: string = config.googleSheetsWebAppUrl;

  setWebAppUrl(url: string) {
    this.webAppUrl = url;
  }

  getWebAppUrl() {
    return this.webAppUrl;
  }

  async fetchData(): Promise<GoogleSheetsData> {
    if (!this.webAppUrl) {
      console.warn('Google Sheets Web App URL is not set. Using mock data for now.');
      return { stores: [], dishes: [], plans: [], orders: [] };
    }
    const response = await fetch(this.webAppUrl);
    if (!response.ok) throw new Error('Failed to fetch data from Google Sheets.');
    const data = await response.json();
    
    // Ensure data structures are correct and parse items if needed
    const parseOrders = (orders: any[]): Order[] => {
      return orders.map(o => ({
        ...o,
        items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items
      }));
    };

    return {
      stores: Array.isArray(data.stores) ? data.stores : [],
      dishes: Array.isArray(data.dishes) ? data.dishes : [],
      plans: Array.isArray(data.plans) ? data.plans : [],
      orders: Array.isArray(data.orders) ? parseOrders(data.orders) : [],
    };
  }

  async postData(action: string, payload: any): Promise<any> {
    if (!this.webAppUrl) throw new Error('Google Apps Script Web App URL is not set.');
    const response = await fetch(this.webAppUrl, {
      method: 'POST',
      body: JSON.stringify({ action, ...payload }),
    });
    if (!response.ok) throw new Error('Failed to post data to Google Sheets.');
    return await response.json();
  }

  // Helper methods for specific actions
  async addStore(name: string) {
    return this.postData('addStore', { name });
  }

  async deleteStore(id: string) {
    return this.postData('deleteStore', { id });
  }

  async addDish(storeId: string, name: string, price: number) {
    return this.postData('addDish', { storeId, name, price });
  }

  async deleteDish(id: string) {
    return this.postData('deleteDish', { id });
  }

  async addPlan(name: string, storeId: string, deadline?: string, mealTime?: string) {
    return this.postData('addPlan', { name, storeId, deadline, mealTime });
  }

  async deletePlan(id: string) {
    return this.postData('deletePlan', { id });
  }

  async addOrder(userName: string, planId: string, planName: string, items: OrderItem[], totalPrice: number) {
    return this.postData('addOrder', { userName, planId, planName, items, totalPrice });
  }

  async updateOrder(id: string, userName: string, items: OrderItem[], totalPrice: number) {
    return this.postData('updateOrder', { id, userName, items, totalPrice });
  }

  async deleteOrder(id: string) {
    return this.postData('deleteOrder', { id });
  }
}

export const googleSheetsService = new GoogleSheetsService();

import { apiClient } from './client';

export const createOrder = async (payload: any) => {
  const orderNo = `ORD${Date.now()}`;
  const res = await apiClient.post('/orders', {
    ...payload,
    id: orderNo,
    orderNo,
    status: 'ACCEPTED',
  });
  return { code: 200, data: res.data };
};

export const getOrderByOrderNo = async (orderNo: string) => {
  const res = await apiClient.get(`/orders/${orderNo}`);
  return { code: 200, data: res.data };
};
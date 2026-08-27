import { apiClient } from './client';

export const getStores = async (params?: { category?: string; keyword?: string }) => {
  const res = await apiClient.get('/stores');
  let data = res.data;
  if (params?.category && params.category !== '全部') {
    data = data.filter((s: any) => s.category === params.category);
  }
  if (params?.keyword) {
    data = data.filter((s: any) => s.name.includes(params.keyword));
  }
  return { code: 200, data };
};

export const getStoreMenus = async (storeId: number) => {
  const res = await apiClient.get(`/stores/${storeId}`);
  return { code: 200, data: res.data };
};
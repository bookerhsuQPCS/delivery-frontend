import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import HomeView from '../HomeView.vue';
import * as storeApi from '../../api/store';

const mockPush = vi.fn();

// 模擬 vue-router
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// 模擬後端 API
const mockStoreList = [
  {
    id: 1,
    name: '胖老爹 美式炸雞',
    category: '美式',
    rating: 4.8,
    deliveryFee: 30,
    minOrderAmount: 150,
    deliveryTime: '20-30 分鐘',
    imageUrl: 'https://placehold.co/400x300',
  },
  {
    id: 2,
    name: '一蘭拉麵',
    category: '日式',
    rating: 4.9,
    deliveryFee: 40,
    minOrderAmount: 200,
    deliveryTime: '25-35 分鐘',
    imageUrl: 'https://placehold.co/400x300',
  },
];

describe('HomeView 首頁與店家列表測試', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
    vi.restoreAllMocks();
  });

  it('載入時應呼叫 getStores 並渲染店家卡片清單', async () => {
    vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      message: 'SUCCESS',
      data: mockStoreList,
    } as any);

    const wrapper = mount(HomeView);
    await flushPromises();

    expect(storeApi.getStores).toHaveBeenCalled();
    expect(wrapper.text()).toContain('胖老爹 美式炸雞');
    expect(wrapper.text()).toContain('一蘭拉麵');
    expect(wrapper.text()).toContain('2 間餐廳上線中');
  });

  it('點擊「美式」分類標籤時應傳入對應類別參數重新請求 API', async () => {
    const spy = vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      message: 'SUCCESS',
      data: [mockStoreList[0]],
    } as any);

    const wrapper = mount(HomeView);
    await flushPromises();

    // 找到「美式」分類按鈕並點擊
    const buttons = wrapper.findAll('button');
    const americanCatBtn = buttons.find((btn) => btn.text().includes('美式'));
    
    expect(americanCatBtn).toBeDefined();
    await americanCatBtn!.trigger('click');
    await flushPromises();

    // 驗證 API 是否傳入 category: '美式'
    expect(spy).toHaveBeenLastCalledWith({
      category: '美式',
      keyword: undefined,
    });
  });

  it('輸入關鍵字並按下 Enter 鍵時應帶入 keyword 參數搜尋', async () => {
    const spy = vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      message: 'SUCCESS',
      data: [mockStoreList[1]],
    } as any);

    const wrapper = mount(HomeView);
    await flushPromises();

    // 找到搜尋輸入框並輸入「拉麵」
    const searchInput = wrapper.find('input[type="text"]');
    await searchInput.setValue('拉麵');
    await searchInput.trigger('keyup.enter');
    await flushPromises();

    expect(spy).toHaveBeenLastCalledWith({
      category: undefined,
      keyword: '拉麵',
    });
  });

  it('查無店家資料時應呈現空狀態與重設篩選按鈕', async () => {
    vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      message: 'SUCCESS',
      data: [],
    } as any);

    const wrapper = mount(HomeView);
    await flushPromises();

    expect(wrapper.text()).toContain('找不到相關的餐廳或美食');
    expect(wrapper.text()).toContain('重設篩選條件');
  });

  it('購物車內有商品時應在右下角顯示浮動購物車按鈕與品項總數', async () => {
    vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      message: 'SUCCESS',
      data: mockStoreList,
    } as any);

    // 注入購物車資料（共 3 份餐點）
    localStorage.setItem(
      'delivery_cart',
      JSON.stringify({
        storeId: 1,
        items: [
          { productId: 101, quantity: 2 },
          { productId: 102, quantity: 1 },
        ],
      }),
    );

    const wrapper = mount(HomeView);
    await flushPromises();

    expect(wrapper.text()).toContain('查看購物車');
    expect(wrapper.text()).toContain('3');

    // 點擊後應導向結帳頁
    const cartButton = wrapper.findAll('button').find((btn) => btn.text().includes('查看購物車'));
    await cartButton!.trigger('click');
    expect(mockPush).toHaveBeenCalledWith('/checkout');
  });
});
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import StoreDetailView from '../StoreDetailView.vue';
import * as storeApi from '../../api/store';

const mockPush = vi.fn();

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
  useRouter: () => ({ push: mockPush }),
}));

const mockStoreData = {
  id: 1,
  name: '胖老爹 美式炸雞專賣',
  rating: 4.8,
  deliveryFee: 30,
  minOrderAmount: 100,
  deliveryTime: '20-30 分鐘',
  imageUrl: 'https://placehold.co/400x300',
  categories: [
    {
      id: 1,
      name: '經典炸雞',
      products: [
        {
          id: 101,
          name: '無骨雞腿排',
          price: 100,
          description: '鮮嫩多汁',
          imageUrl: 'https://placehold.co/100x100',
          optionGroups: [
            {
              id: 11,
              name: '調味粉',
              isRequired: true,
              items: [
                { id: 1001, name: '胡椒粉', extraPrice: 0 },
                { id: 1002, name: '起司粉', extraPrice: 15 },
              ],
            },
          ],
        },
      ],
    },
  ],
};

describe('StoreDetailView 極限覆蓋率測試', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
    vi.restoreAllMocks();
  });

  it('選購餐點時應可增減彈窗數量與選取加價配料', async () => {
    vi.spyOn(storeApi, 'getStoreMenus').mockResolvedValue({
      code: 200,
      data: mockStoreData,
    } as any);

    const wrapper = mount(StoreDetailView, {
      global: { mocks: { $router: { push: mockPush } } },
    });
    await flushPromises();

    // 點擊開啟 Modal
    const openBtn = wrapper.find('button.bg-emerald-50');
    await openBtn.trigger('click');
    await flushPromises();

    // 選擇起司粉 (+15)
    const cheeseRadio = wrapper.findAll('input[type="radio"]').find(r => r.attributes('value') === '1002');
    await cheeseRadio!.setValue();
    await flushPromises();

    // 數量加 1 (共 2 份)
    const plusBtn = wrapper.findAll('button').find(b => b.text() === '+');
    await plusBtn!.trigger('click');
    await flushPromises();

    // 總金額應為 (100 + 15) * 2 = 230
    expect(wrapper.text()).toContain('加入購物車 · $230');

    // 加入購物車
    const addConfirmBtn = wrapper.findAll('button').find(b => b.text().includes('加入購物車 ·'));
    await addConfirmBtn!.trigger('click');
    await flushPromises();

    // 驗證底部結帳列
    expect(wrapper.text()).toContain('預估結帳金額');
    expect(wrapper.text()).toContain('$260'); // 230 + 30 運費
  });

  it('API 請求失敗時應妥善捕捉例外', async () => {
    vi.spyOn(storeApi, 'getStoreMenus').mockRejectedValue(new Error('Fetch Error'));
    const wrapper = mount(StoreDetailView, {
      global: { mocks: { $router: { push: mockPush } } },
    });
    await flushPromises();
    expect(wrapper.text()).toContain('餐廳菜單');
  });
});
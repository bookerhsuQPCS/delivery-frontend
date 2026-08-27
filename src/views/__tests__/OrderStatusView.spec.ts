import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import OrderStatusView from '../OrderStatusView.vue';
import * as orderApi from '../../api/order';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { orderNo: 'ORD20260826001' } }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe('OrderStatusView 極限覆蓋率測試', () => {
  let alertMock: any;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.restoreAllMocks();
    alertMock = vi.spyOn(globalThis, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('推進計時器時應自動流轉至配送中並可點擊撥打電話', async () => {
    vi.spyOn(orderApi, 'getOrderByOrderNo').mockResolvedValue({
      code: 200,
      data: {
        orderNo: 'ORD20260826001',
        status: 'ACCEPTED',
        deliveryAddress: '新北市汐止區',
        contactPhone: '0912345678',
        note: '放警衛室',
        totalAmount: 250,
      },
    } as any);

    const wrapper = mount(OrderStatusView, {
      global: { mocks: { $router: { push: vi.fn() } } },
    });
    await flushPromises();

    // 推進 5 秒 -> 進入配送中 (currentStepIndex = 2)
    vi.advanceTimersByTime(5000);
    await flushPromises();

    expect(wrapper.text()).toContain('外送員配送中');
    expect(wrapper.text()).toContain('外送專員 林先生');

    // 點擊聯絡外送員
    const callBtn = wrapper.findAll('button').find((b) => b.text().includes('聯絡外送員'));
    expect(callBtn).toBeDefined();
    await callBtn!.trigger('click');
    expect(alertMock).toHaveBeenCalledWith('撥打給外送員：0987-654-321');

    // 再推進 5 秒 -> 進入已送達 (currentStepIndex = 3)
    vi.advanceTimersByTime(5000);
    await flushPromises();
    expect(wrapper.text()).toContain('餐點已送達');
  });

  it('載入訂單失敗時應能正常結束 loading', async () => {
    vi.spyOn(orderApi, 'getOrderByOrderNo').mockRejectedValue(new Error('Load Failed'));
    const wrapper = mount(OrderStatusView, {
      global: { mocks: { $router: { push: vi.fn() } } },
    });
    await flushPromises();
    expect(wrapper.text()).toContain('回首頁');
  });
});
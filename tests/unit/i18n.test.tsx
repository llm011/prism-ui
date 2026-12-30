import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DataTable,
  Dialog,
  Drawer,
  I18nProvider,
  Pagination,
  Panel,
  Spinner,
  ToastProvider,
  enMessages,
  getPrismLocale,
  getPrismMessages,
  mergePrismMessages,
  resolvePrismMessages,
  setPrismLocale,
  toast,
  usePrismI18n,
  usePrismMessages,
  zhCNMessages,
  type PrismLocale,
} from '../../src/react/index.js';
import { Dialog as LegacyDialog } from '../../src/react/dialog.js';
import { mountAlertDialog } from '../../src/browser/alert-dialog.js';
import { mountDialog } from '../../src/browser/dialog.js';
import { mountDrawer } from '../../src/browser/drawer.js';
import { setPrismLocale as setBrowserPrismLocale, getPrismLocale as getBrowserPrismLocale } from '../../src/browser/i18n.js';
import { mountPagination } from '../../src/browser/pagination.js';
import { mountPanel } from '../../src/browser/panel.js';
import { mountPopover } from '../../src/browser/popover.js';
import { mountSelect } from '../../src/browser/select.js';
import { mountSpinner } from '../../src/browser/spinner.js';
import { mountTable } from '../../src/browser/table.js';
import { mountToast } from '../../src/browser/toast.js';

afterEach(() => {
  cleanup();
  setPrismLocale('en');
});

function Probe() {
  const { locale, messages } = usePrismI18n();
  const direct = usePrismMessages();
  expect(direct).toBe(messages);
  return <div data-testid="probe">{locale}:{messages.dialog.close}:{messages.pagination.previous}</div>;
}

describe('i18n defaults & backward compatibility (en)', () => {
  it('falls back to enMessages when no I18nProvider is mounted', () => {
    render(
      <>
        <Probe />
        <Pagination page={2} total={45} pageSize={20} showSummary />
        <Spinner />
        <Panel loading>
          <Panel.Header><Panel.Title>Title</Panel.Title></Panel.Header>
          <Panel.Body>Body</Panel.Body>
        </Panel>
        <DataTable
          columns={[{ key: 'name', header: 'Name' }, { key: 'active', header: 'Active' }]}
          rows={[]}
          selectable
        />
        <ToastProvider>
          <div />
        </ToastProvider>
      </>,
    );

    expect(screen.getByTestId('probe')).toHaveTextContent('en:Close:Previous');
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByText('21–40 of 45')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveTextContent('Previous');
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveTextContent('Next');
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.getByText('No rows.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('keeps enMessages boolean cell formatting as Yes / No', () => {
    render(
      <DataTable
        columns={[{ key: 'active', header: 'Active' }]}
        rows={[{ id: 1, active: true }, { id: 2, active: false }]}
      />,
    );
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
  });
});

describe('I18nProvider locale="zh-CN"', () => {
  it('localizes Dialog, LegacyDialog, Drawer, Toast (imperative), Pagination, Table, Panel, and Spinner', () => {
    render(
      <I18nProvider locale="zh-CN">
        <ToastProvider>
          <Dialog>
            <Dialog.Trigger>打开弹窗</Dialog.Trigger>
            <Dialog.Content title="弹窗标题">内容</Dialog.Content>
          </Dialog>
          <Drawer>
            <Drawer.Trigger>打开抽屉</Drawer.Trigger>
            <Drawer.Content title="抽屉标题">抽屉内容</Drawer.Content>
          </Drawer>
          <Pagination page={2} total={45} pageSize={20} showSummary />
          <Panel loading>
            <Panel.Header><Panel.Title>面板</Panel.Title></Panel.Header>
            <Panel.Body>内容</Panel.Body>
          </Panel>
          <Spinner />
          <DataTable
            columns={[{ key: 'name', header: '名称' }]}
            rows={[]}
            selectable
          />
          <DataTable
            columns={[{ key: 'name', header: '名称' }, { key: 'active', header: '启用' }]}
            rows={[{ id: 1, name: '甲', active: true }, { id: 2, name: '乙', active: false }]}
            selectable
          />
        </ToastProvider>
      </I18nProvider>,
    );

    act(() => {
      toast.info('已保存');
    });

    fireEvent.click(screen.getByRole('button', { name: '打开弹窗' }));
    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    fireEvent.click(screen.getByRole('button', { name: '打开抽屉' }));
    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    expect(screen.getByRole('region', { name: '通知' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '关闭通知' })).toBeInTheDocument();

    expect(screen.getByRole('navigation', { name: '分页' })).toBeInTheDocument();
    expect(screen.getByText('21–40 / 共 45 条')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '上一页' })).toHaveTextContent('上一页');
    expect(screen.getByRole('button', { name: '下一页' })).toHaveTextContent('下一页');
    expect(screen.getByRole('button', { name: '第 1 页' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '第 2 页' })).toHaveAttribute('aria-current', 'page');

    expect(screen.getByText('加载中…')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '加载中' })).toBeInTheDocument();

    expect(screen.getByText('暂无数据')).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox', { name: '全选' })).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: '选择第 1 行' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: '选择第 2 行' })).toBeInTheDocument();
    expect(screen.getByText('是')).toBeInTheDocument();
    expect(screen.getByText('否')).toBeInTheDocument();
  });

  it('localizes legacy react/dialog close button aria-label', () => {
    render(
      <I18nProvider locale="zh-CN">
        <LegacyDialog open>
          <LegacyDialog.Trigger><button type="button">打开</button></LegacyDialog.Trigger>
          <LegacyDialog.Content title="旧弹窗">内容</LegacyDialog.Content>
        </LegacyDialog>
      </I18nProvider>,
    );
    expect(screen.getByRole('button', { name: '关闭', hidden: true })).toBeInTheDocument();
  });
});

describe('deep merge, nesting, and precedence', () => {
  it('deep-merges partial messages overrides onto the selected locale', () => {
    render(
      <I18nProvider
        locale="zh-CN"
        messages={{
          pagination: { rangeSummary: (s, e, t) => `第 ${s}-${e} 条，共 ${t} 条` },
          dialog: { close: '关掉' },
        }}
      >
        <Probe />
        <Pagination page={1} total={30} pageSize={10} showSummary />
      </I18nProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('zh-CN:关掉:上一页');
    expect(screen.getByText('第 1-10 条，共 30 条')).toBeInTheDocument();
  });

  it('supports nested providers inheriting or switching locale', () => {
    render(
      <I18nProvider locale="zh-CN" messages={{ dialog: { close: '外层关闭' } }}>
        <I18nProvider messages={{ pagination: { previous: '上页' } }}>
          <div data-testid="inherit"><Probe /></div>
        </I18nProvider>
        <I18nProvider locale="en">
          <div data-testid="switch-en"><Probe /></div>
        </I18nProvider>
      </I18nProvider>,
    );
    expect(screen.getByTestId('inherit')).toHaveTextContent('zh-CN:外层关闭:上页');
    expect(screen.getByTestId('switch-en')).toHaveTextContent('en:Close:Previous');
  });

  it('gives explicit component props precedence over provider messages', () => {
    render(
      <I18nProvider
        locale="zh-CN"
        messages={{
          drawer: { close: 'Provider 关闭' },
          pagination: { previous: 'Provider 上页', next: 'Provider 下页', ariaLabel: 'Provider 分页' },
          table: { empty: 'Provider 空', selectAll: 'Provider 全选' },
          toast: { regionLabel: 'Provider 通知', dismiss: 'Provider 关闭通知' },
        }}
      >
        <ToastProvider ariaLabel="Prop 通知">
          <Drawer defaultOpen>
            <Drawer.Content title="标题" closeLabel="Prop 关闭">正文</Drawer.Content>
          </Drawer>
          <Pagination
            page={1}
            totalPages={3}
            prevLabel="Prop 上页"
            nextLabel="Prop 下页"
            aria-label="Prop 分页"
          />
          <DataTable
            columns={[{ key: 'name', header: '名称' }]}
            rows={[]}
            empty="Prop 空"
            selectable
            selection={{ selectAllLabel: 'Prop 全选' }}
          />
          <Spinner label="Prop 加载" />
        </ToastProvider>
      </I18nProvider>,
    );

    act(() => {
      toast({ title: '提示', closeLabel: 'Prop 关闭提示' });
    });

    expect(screen.getByRole('button', { name: 'Prop 关闭' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Prop 关闭' }));
    expect(screen.getByRole('navigation', { name: 'Prop 分页' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous page' })).toBeNull();
    expect(screen.getByRole('button', { name: '上一页' })).toHaveTextContent('Prop 上页');
    expect(screen.getByRole('button', { name: '下一页' })).toHaveTextContent('Prop 下页');
    expect(screen.getByText('Prop 空')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Prop 全选' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Prop 加载' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Prop 通知' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Prop 关闭提示' })).toBeInTheDocument();
  });
});

describe('Pagination Chinese summary edge cases', () => {
  it('handles 0, NaN, negative total, negative page, and invalid pageSize cleanly', () => {
    const { rerender } = render(
      <I18nProvider locale="zh-CN">
        <Pagination page={1} total={0} pageSize={10} showSummary />
      </I18nProvider>,
    );
    expect(screen.getByText('共 0 条')).toBeInTheDocument();

    rerender(
      <I18nProvider locale="zh-CN">
        <Pagination page={1} total={-5} pageSize={10} showSummary />
      </I18nProvider>,
    );
    expect(screen.getByText('共 0 条')).toBeInTheDocument();

    rerender(
      <I18nProvider locale="zh-CN">
        <Pagination page={Number.NaN} total={NaN} pageSize={10} showSummary />
      </I18nProvider>,
    );
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();

    rerender(
      <I18nProvider locale="zh-CN">
        <Pagination page={-3} total={25} pageSize={-10} showSummary />
      </I18nProvider>,
    );
    expect(screen.getByText('1–20 / 共 25 条')).toBeInTheDocument();
  });
});

describe('global locale helper & browser mounts', () => {
  it('setPrismLocale / getPrismLocale / resolvePrismMessages work cleanly', () => {
    expect(getPrismLocale()).toBe('en');
    expect(getPrismMessages()).toBe(enMessages);

    setPrismLocale('zh-CN', { table: { empty: '无记录' } });
    expect(getPrismLocale()).toBe('zh-CN');
    expect(getPrismMessages().table.empty).toBe('无记录');
    expect(getPrismMessages().dialog.close).toBe(zhCNMessages.dialog.close);

    const custom = resolvePrismMessages('en', { panel: { loading: 'Fetching…' } });
    expect(custom.panel.loading).toBe('Fetching…');
    expect(custom.dialog.close).toBe('Close');
  });

  it('ignores explicit undefined overrides in mergePrismMessages', () => {
    const merged = mergePrismMessages(zhCNMessages, {
      dialog: { close: undefined },
      pagination: { previous: undefined, next: '下页' },
    });
    expect(merged.dialog.close).toBe('关闭');
    expect(merged.pagination.previous).toBe('上一页');
    expect(merged.pagination.next).toBe('下页');
  });

  it('normalizes unknown locale and prototype keys to en in I18nProvider and helpers', () => {
    render(
      <>
        <I18nProvider locale={'fr-FR' as PrismLocale}>
          <div data-testid="unknown-locale"><Probe /></div>
        </I18nProvider>
        <I18nProvider locale={'toString' as PrismLocale}>
          <div data-testid="proto-locale"><Probe /></div>
        </I18nProvider>
      </>,
    );
    expect(screen.getByTestId('unknown-locale')).toHaveTextContent('en:Close:Previous');
    expect(screen.getByTestId('proto-locale')).toHaveTextContent('en:Close:Previous');
    expect(resolvePrismMessages('toString' as PrismLocale).dialog.close).toBe('Close');
    setBrowserPrismLocale('constructor' as PrismLocale);
    expect(getBrowserPrismLocale()).toBe('en');
  });

  it('localizes Panel collapse/expand title and DataTable sort button title', () => {
    render(
      <I18nProvider locale="zh-CN">
        <Panel collapsible defaultOpen>
          <Panel.Header><Panel.Title>折叠面板</Panel.Title></Panel.Header>
          <Panel.Body>内容</Panel.Body>
        </Panel>
        <DataTable
          columns={[{ key: 'name', header: '名称', sortable: true }]}
          rows={[{ id: 1, name: '甲' }]}
        />
      </I18nProvider>,
    );
    const collapseBtn = screen.getByRole('button', { name: '折叠面板' });
    expect(collapseBtn).toHaveAttribute('title', '收起');
    fireEvent.click(collapseBtn);
    expect(collapseBtn).toHaveAttribute('title', '展开');
    expect(screen.getByRole('button', { name: '名称' })).toHaveAttribute('title', '排序');
  });

  it('browser mounts honor locale: "zh-CN"', () => {
    const containers = Array.from({ length: 10 }, () => {
      const el = document.createElement('div');
      document.body.appendChild(el);
      return el;
    });

    let unmounts: Array<() => void> = [];
    act(() => {
      unmounts = [
        mountDialog(containers[0]!, { trigger: '弹窗', title: '标题', locale: 'zh-CN' }),
        mountDrawer(containers[1]!, { trigger: '抽屉', title: '标题', locale: 'zh-CN' }),
        mountAlertDialog(containers[2]!, { trigger: '警告', title: '标题', locale: 'zh-CN' }),
        mountToast(containers[3]!, { locale: 'zh-CN', initialToasts: [{ title: '消息' }] }),
        mountPagination(containers[4]!, { page: 1, total: 15, pageSize: 10, showSummary: true, locale: 'zh-CN' }),
        mountPanel(containers[5]!, { title: '面板', loading: true, locale: 'zh-CN' }),
        mountSpinner(containers[6]!, { locale: 'zh-CN' }),
        mountTable(containers[7]!, { columns: [{ key: 'name', header: '名称' }], rows: [], selectable: true, locale: 'zh-CN' }),
        mountSelect(containers[8]!, { items: [{ value: 'a', label: '甲' }], locale: 'zh-CN' }),
        mountPopover(containers[9]!, { trigger: '气泡', title: '气泡标题', locale: 'zh-CN' }),
      ];
    });

    expect(screen.getByText('请选择…')).toBeInTheDocument();

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '气泡' }));
    });
    expect(screen.getByRole('button', { name: '关闭' })).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '弹窗' }));
    });
    expect(screen.getByRole('button', { name: '完成' })).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '抽屉' }));
    });
    expect(screen.getByRole('button', { name: '完成' })).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '警告' }));
    });
    expect(screen.getByRole('button', { name: '取消' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '确认' })).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: '取消' }));
    });

    expect(screen.getByRole('region', { name: '通知' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '关闭通知' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '分页' })).toBeInTheDocument();
    expect(screen.getByText('1–10 / 共 15 条')).toBeInTheDocument();
    expect(screen.getByText('加载中…')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '加载中' })).toBeInTheDocument();
    expect(screen.getByText('暂无数据')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: '全选' })).toBeInTheDocument();

    act(() => {
      unmounts.forEach((fn) => fn());
    });
    containers.forEach((el) => el.remove());
  });
});

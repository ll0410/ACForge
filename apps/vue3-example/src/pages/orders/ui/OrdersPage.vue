<script setup lang="ts">
import { computed } from 'vue'
import { AsyncBoundary, useCan, useTable, useUrlState, type TableQuery } from '@acforge/ui'
import { ORDER_STATUSES, fetchOrders, isOrderStatus, type Order, type OrderStatus } from '@/entities/order'
import { useCancelOrder } from '@/features/cancel-order'

const PAGE_SIZE = 20

const status = useUrlState<string | undefined>('status', undefined)

function fetchPage(signal: AbortSignal, query: TableQuery) {
  const statusFilter = query.filters?.status
  return fetchOrders(signal, {
    page: query.page,
    pageSize: query.pageSize,
    status: isOrderStatus(statusFilter) ? statusFilter : undefined,
    sort: query.sort,
    order: query.order,
  })
}

const { rows, total, loading, error, page, sort, order, reload } = useTable<Order>(fetchPage, {
  pageSize: PAGE_SIZE,
  defaultSort: 'createdAt',
  defaultOrder: 'desc',
  filters: { status },
})

const canCancel = useCan('order:cancel')
const { cancel, cancelling } = useCancelOrder(() => {
  void reload()
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

function goToPage(next: number): void {
  page.value = Math.min(Math.max(1, next), totalPages.value)
}

function toggleAmountSort(): void {
  if (sort.value === 'amount') {
    order.value = order.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sort.value = 'amount'
  order.value = 'desc'
}

function onStatusChange(event: Event): void {
  const target = event.target as HTMLSelectElement
  status.value = target.value === '' ? undefined : target.value
}

function onCancel(id: string): void {
  void cancel(id)
}

function retry(): void {
  void reload()
}

function isCancellable(current: OrderStatus): boolean {
  return current === 'pending' || current === 'paid'
}
</script>

<template>
  <section class="orders">
    <header class="orders__bar">
      <h2>订单</h2>
      <label class="orders__field">
        状态
        <select :value="status ?? ''" data-testid="status-filter" @change="onStatusChange">
          <option value="">全部</option>
          <option v-for="option in ORDER_STATUSES" :key="option" :value="option">{{ option }}</option>
        </select>
      </label>
      <button type="button" data-testid="sort-amount" @click="toggleAmountSort">按金额排序</button>
    </header>

    <AsyncBoundary
      :loading="loading"
      :error="error"
      :empty="rows.length === 0"
      empty-text="没有符合条件的订单"
      @retry="retry"
    >
      <table class="orders__table" data-testid="orders-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th>金额</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id" data-testid="order-row" :data-order-id="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.customer }}</td>
            <td data-testid="order-amount">{{ row.amount.toFixed(2) }}</td>
            <td data-testid="order-status">{{ row.status }}</td>
            <td>{{ row.createdAt.slice(0, 10) }}</td>
            <td>
              <button
                type="button"
                :disabled="!canCancel || !isCancellable(row.status) || cancelling"
                :data-testid="`cancel-${row.id}`"
                @click="onCancel(row.id)"
              >
                取消
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <footer class="orders__pager">
        <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)">上一页</button>
        <span data-testid="pager">第 {{ page }} / {{ totalPages }} 页 · 共 {{ total }} 条</span>
        <button type="button" :disabled="page >= totalPages" @click="goToPage(page + 1)">下一页</button>
      </footer>
    </AsyncBoundary>
  </section>
</template>

<style scoped>
.orders__bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.orders__field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.orders__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.orders__table th,
.orders__table td {
  padding: 8px 12px;
  border-bottom: 1px solid #e4e4e7;
  text-align: left;
}

.orders__pager {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  font-size: 14px;
}
</style>
